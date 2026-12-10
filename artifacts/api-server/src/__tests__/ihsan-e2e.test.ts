import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { eq, inArray, like, sql } from "drizzle-orm";
import {
  db,
  pool,
  createTransactionRunner,
  runInTransaction,
  usersTable,
  invitationCodesTable,
  rateLimitEventsTable,
} from "@workspace/db";
import { createApp } from "../app";
import { cleanupExpiredRateLimitEvents } from "../lib/validation";

interface TestResponse {
  status: number;
  body: any;
  headers: http.IncomingHttpHeaders;
}

async function req(
  baseUrl: string,
  method: string,
  path: string,
  opts: { authId?: string; body?: unknown; headers?: Record<string, string> } = {},
): Promise<TestResponse> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...(opts.headers ?? {}),
  };
  if (opts.authId) {
    headers["x-test-auth-user"] = opts.authId;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  const text = await res.text();
  let parsed: any = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  const rawHeaders: http.IncomingHttpHeaders = {};
  res.headers.forEach((v, k) => {
    rawHeaders[k] = v;
  });

  return { status: res.status, body: parsed, headers: rawHeaders };
}

async function runTests() {
  const runId = `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const qari1Auth = `${runId}_qari1`;
  const qari2Auth = `${runId}_qari2`;
  const hafiz1Auth = `${runId}_hafiz1`;
  const hafiz2Auth = `${runId}_hafiz2`;
  const allTestAuthIds = [qari1Auth, qari2Auth, hafiz1Auth, hafiz2Auth];

  // Create isolated Express app with injected test authResolver (never present on real server)
  const app = createApp({
    disableClerkMiddleware: true,
    disableLogging: true,
    allowedOrigins: ["https://ihsan.allowed.test"],
    trustProxyHops: 1,
    authResolver: (r) => {
      const h = r.headers["x-test-auth-user"];
      return typeof h === "string" && h.length > 0 ? h : null;
    },
    inviteRedeemLimit: { windowMs: 60_000, maxRequests: 6 },
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  const results: Array<{ name: string; passed: boolean; error?: string }> = [];

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      results.push({ name, passed: true });
      console.log(`  PASS  ${name}`);
    } catch (err: any) {
      results.push({ name, passed: false, error: err?.message ?? String(err) });
      console.error(`  FAIL  ${name}: ${err?.message ?? err}`);
    }
  }

  let qari1Id = "";
  let qari2Id = "";
  let hafiz1Id = "";
  let hafiz2Id = "";
  let link1Id = "";
  let session1Id = "";

  try {
    await test("1. Unauthenticated requests return 401", async () => {
      const r1 = await req(baseUrl, "GET", "/api/me");
      assert.equal(r1.status, 401);
      const r2 = await req(baseUrl, "GET", "/api/hafiz/overview");
      assert.equal(r2.status, 401);
      const r3 = await req(baseUrl, "GET", "/api/qari/students");
      assert.equal(r3.status, 401);
    });

    await test("2. Role onboarding creates Hafiz & Qari accounts and blocks role changes (409)", async () => {
      const before = await req(baseUrl, "GET", "/api/me", { authId: qari1Auth });
      assert.equal(before.status, 200);
      assert.equal(before.body.user, null);

      const blockedBeforeOnboard = await req(baseUrl, "GET", "/api/qari/students", {
        authId: qari1Auth,
      });
      assert.equal(blockedBeforeOnboard.status, 403);

      const q1 = await req(baseUrl, "POST", "/api/onboarding", {
        authId: qari1Auth,
        body: { role: "qari", displayName: "Qari Test One", city: "Leicester" },
      });
      assert.equal(q1.status, 201);
      qari1Id = q1.body.user.id;

      // Role is immutable in v1.0
      const duplicate = await req(baseUrl, "POST", "/api/onboarding", {
        authId: qari1Auth,
        body: { role: "hafiz", displayName: "Attempted Switch" },
      });
      assert.equal(duplicate.status, 409);

      const q2 = await req(baseUrl, "POST", "/api/onboarding", {
        authId: qari2Auth,
        body: { role: "qari", displayName: "Qari Test Two", city: "Bradford" },
      });
      assert.equal(q2.status, 201);
      qari2Id = q2.body.user.id;

      const h1 = await req(baseUrl, "POST", "/api/onboarding", {
        authId: hafiz1Auth,
        body: { role: "hafiz", displayName: "Hafiz Test One", city: "London" },
      });
      assert.equal(h1.status, 201);
      hafiz1Id = h1.body.user.id;

      const h2 = await req(baseUrl, "POST", "/api/onboarding", {
        authId: hafiz2Auth,
        body: { role: "hafiz", displayName: "Hafiz Test Two", city: "Glasgow" },
      });
      assert.equal(h2.status, 201);
      hafiz2Id = h2.body.user.id;
    });

    await test("3. Invitation code generation, revocation, expiry & single-use atomic redemption", async () => {
      // Hafiz cannot generate invite codes
      const forbiddenGen = await req(baseUrl, "POST", "/api/invitations", {
        authId: hafiz1Auth,
        body: {},
      });
      assert.equal(forbiddenGen.status, 403);

      // Qari generates a code and revokes it
      const revCodeRes = await req(baseUrl, "POST", "/api/invitations", {
        authId: qari1Auth,
        body: { expiresInDays: 7 },
      });
      assert.equal(revCodeRes.status, 201);
      const revId = revCodeRes.body.invitation.id;
      const revCode = revCodeRes.body.invitation.code;

      const revokeRes = await req(baseUrl, "POST", `/api/invitations/${revId}/revoke`, {
        authId: qari1Auth,
      });
      assert.equal(revokeRes.status, 200);
      assert.equal(revokeRes.body.invitation.status, "revoked");

      const tryRevoked = await req(baseUrl, "POST", "/api/invitations/redeem", {
        authId: hafiz1Auth,
        body: { code: revCode },
      });
      assert.equal(tryRevoked.status, 400);

      // Expired code cannot be redeemed
      const expRes = await req(baseUrl, "POST", "/api/invitations", {
        authId: qari1Auth,
        body: {},
      });
      await db
        .update(invitationCodesTable)
        .set({ expiresAt: new Date(Date.now() - 60_000) })
        .where(eq(invitationCodesTable.id, expRes.body.invitation.id));

      const tryExpired = await req(baseUrl, "POST", "/api/invitations/redeem", {
        authId: hafiz1Auth,
        body: { code: expRes.body.invitation.code },
      });
      assert.equal(tryExpired.status, 400);

      // Atomic redemption race: two Huffaz try to redeem the SAME single-use code simultaneously
      const raceCodeRes = await req(baseUrl, "POST", "/api/invitations", {
        authId: qari1Auth,
        body: {},
      });
      const sharedCode = raceCodeRes.body.invitation.code;

      const [rA, rB] = await Promise.all([
        req(baseUrl, "POST", "/api/invitations/redeem", {
          authId: hafiz1Auth,
          body: { code: sharedCode },
        }),
        req(baseUrl, "POST", "/api/invitations/redeem", {
          authId: hafiz2Auth,
          body: { code: sharedCode },
        }),
      ]);

      const statuses = [rA.status, rB.status].sort();
      assert.deepEqual(statuses, [201, 400], "Exactly one Hafiz must win the atomic redemption");

      // Ensure hafiz1 is connected to qari1 (if hafiz2 won the race, issue a second code for hafiz1)
      if (rA.status === 201) {
        link1Id = rA.body.connection.linkId;
        // Connect hafiz2 to qari1 as well (proving Qari supports multiple students)
        const c2 = await req(baseUrl, "POST", "/api/invitations", { authId: qari1Auth, body: {} });
        const r2 = await req(baseUrl, "POST", "/api/invitations/redeem", {
          authId: hafiz2Auth,
          body: { code: c2.body.invitation.code },
        });
        assert.equal(r2.status, 201, "Qari must be able to support multiple active students");
      } else {
        const c1 = await req(baseUrl, "POST", "/api/invitations", { authId: qari1Auth, body: {} });
        const r1 = await req(baseUrl, "POST", "/api/invitations/redeem", {
          authId: hafiz1Auth,
          body: { code: c1.body.invitation.code },
        });
        assert.equal(r1.status, 201);
        link1Id = r1.body.connection.linkId;
      }
    });

    await test("4. Enforce strictly one active Qari per Hafiz (409 on second connection)", async () => {
      const q2Code = await req(baseUrl, "POST", "/api/invitations", {
        authId: qari2Auth,
        body: {},
      });
      assert.equal(q2Code.status, 201);

      const secondLink = await req(baseUrl, "POST", "/api/invitations/redeem", {
        authId: hafiz1Auth,
        body: { code: q2Code.body.invitation.code },
      });
      assert.equal(secondLink.status, 409);
    });

    await test("5. Teacher-led 30-Para assessment, personalized assignment, and external meeting link validation", async () => {
      // Hafiz cannot assess themselves
      const selfAssess = await req(baseUrl, "PUT", `/api/qari/students/${hafiz1Id}/paras/8`, {
        authId: hafiz1Auth,
        body: { status: "strong" },
      });
      assert.equal(selfAssess.status, 403);

      // Unconnected Qari2 cannot read or assess Hafiz1
      const unauthRead = await req(baseUrl, "GET", `/api/qari/students/${hafiz1Id}`, {
        authId: qari2Auth,
      });
      assert.equal(unauthRead.status, 403);

      const unauthAssess = await req(baseUrl, "PUT", `/api/qari/students/${hafiz1Id}/paras/8`, {
        authId: qari2Auth,
        body: { status: "weak" },
      });
      assert.equal(unauthAssess.status, 403);

      // Connected Qari1 assesses Para 8
      const assess = await req(baseUrl, "PUT", `/api/qari/students/${hafiz1Id}/paras/8`, {
        authId: qari1Auth,
        body: {
          status: "weak",
          tajwidNote: "Let qalqalah settle cleanly.",
          fluencyNote: "Two pauses near Al-A'raf opening.",
          mutashabihatNote: "Watch similar endings in Para 9.",
          revisionFocus: "Read one page aloud daily.",
        },
      });
      assert.equal(assess.status, 200);
      assert.equal(assess.body.assessment.status, "weak");

      // Connected Qari1 creates personalized revision assignment
      const assign = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/assignments`, {
        authId: qari1Auth,
        body: {
          paraNumber: 8,
          portionText: "Al-A'raf 1–58",
          privateNote: "Prepare calmly before Thursday.",
        },
      });
      assert.equal(assign.status, 201);
      assert.equal(assign.body.assignment.paraNumber, 8);

      // Reject insecure / unsupported meeting URLs
      const badUrls = [
        "http://meet.google.com/abc-defg-hij",
        "javascript:alert(1)",
        "https://evil.example.com/phish",
        "https://169.254.169.254/latest/meta-data",
      ];
      for (const bad of badUrls) {
        const res = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
          authId: qari1Auth,
          body: {
            scheduledDate: "2026-12-15",
            scheduledTime: "06:30",
            portionText: "Para 8 · Al-A'raf",
            mode: "Video call",
            meetingUrl: bad,
          },
        });
        assert.equal(res.status, 400, `Should reject invalid meeting URL: ${bad}`);
      }

      // Accept valid supported HTTPS meeting link
      const goodSession = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari1Auth,
        body: {
          scheduledDate: "2026-12-15",
          scheduledTime: "06:30",
          portionText: "Para 8 · Al-A'raf 1–58",
          mode: "Video call",
          meetingUrl: "https://meet.google.com/ihs-test-xyz",
        },
      });
      assert.equal(goodSession.status, 201);
      session1Id = goodSession.body.session.id;
    });

    await test("6. Private reflections are accessible ONLY to their Hafiz author", async () => {
      const addRef = await req(baseUrl, "POST", "/api/hafiz/reflections", {
        authId: hafiz1Auth,
        body: { bodyText: "Al-A'raf felt steadier after Fajr today." },
      });
      assert.equal(addRef.status, 201);

      // Qari cannot access /api/hafiz/reflections
      const qariRef = await req(baseUrl, "GET", "/api/hafiz/reflections", {
        authId: qari1Auth,
      });
      assert.equal(qariRef.status, 403);

      // Qari student detail NEVER includes reflections
      const qariDetail = await req(baseUrl, "GET", `/api/qari/students/${hafiz1Id}`, {
        authId: qari1Auth,
      });
      assert.equal(qariDetail.status, 200);
      assert.equal("reflections" in qariDetail.body, false);

      // Other Hafiz cannot see Hafiz1's reflections
      const h2Ref = await req(baseUrl, "GET", "/api/hafiz/reflections", {
        authId: hafiz2Auth,
      });
      assert.equal(h2Ref.status, 200);
      assert.equal(h2Ref.body.reflections.length, 0);
    });

    await test("7. Disconnection immediately revokes Qari access while preserving Hafiz revision history", async () => {
      const completed = await req(baseUrl, "PATCH", `/api/qari/sessions/${session1Id}`, {
        authId: qari1Auth,
        body: { status: "completed" },
      });
      assert.equal(completed.status, 200);

      const disc = await req(baseUrl, "POST", `/api/connections/${link1Id}/disconnect`, {
        authId: hafiz1Auth,
      });
      assert.equal(disc.status, 200);
      assert.equal(disc.body.disconnected, true);

      // Qari1 immediately loses access to student detail, assessment, and session update
      const afterRead = await req(baseUrl, "GET", `/api/qari/students/${hafiz1Id}`, {
        authId: qari1Auth,
      });
      assert.equal(afterRead.status, 403);

      const afterAssess = await req(baseUrl, "PUT", `/api/qari/students/${hafiz1Id}/paras/8`, {
        authId: qari1Auth,
        body: { status: "strong" },
      });
      assert.equal(afterAssess.status, 403);

      const afterSessionPatch = await req(baseUrl, "PATCH", `/api/qari/sessions/${session1Id}`, {
        authId: qari1Auth,
        body: { status: "cancelled" },
      });
      assert.equal(afterSessionPatch.status, 403);

      // Hafiz1 keeps ALL revision history after disconnecting!
      const h1Overview = await req(baseUrl, "GET", "/api/hafiz/overview", {
        authId: hafiz1Auth,
      });
      assert.equal(h1Overview.status, 200);
      assert.equal(h1Overview.body.activeConnection, null);
      assert.equal(h1Overview.body.paras[8].status, "weak");
      assert.equal(h1Overview.body.paras[8].feedback.tajwid, "Let qalqalah settle cleanly.");
      assert.equal(h1Overview.body.activeAssignment.paraNumber, 8);
      assert.equal(h1Overview.body.sessions.length, 1);
      assert.equal(h1Overview.body.sessions[0].status, "completed");
      assert.equal(h1Overview.body.reflections.length, 1);

      // After disconnection, Hafiz1 can now connect to Qari2
      const q2Code = await req(baseUrl, "POST", "/api/invitations", {
        authId: qari2Auth,
        body: {},
      });
      const reconnect = await req(baseUrl, "POST", "/api/invitations/redeem", {
        authId: hafiz1Auth,
        body: { code: q2Code.body.invitation.code },
      });
      assert.equal(reconnect.status, 201);

      const newQariList = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
      assert.equal(newQariList.status, 200);
      const student = newQariList.body.students.find((s: any) => s.id === hafiz1Id);
      assert.ok(student);
      assert.equal(student.latestCompletedSession, null, "Qari2 must not see Qari1's completed sitting");
    });

    await test("8. Rate limiting blocks excessive invitation redemption attempts (429)", async () => {
      let saw429 = false;
      for (let i = 0; i < 8; i++) {
        const res = await req(baseUrl, "POST", "/api/invitations/redeem", {
          authId: hafiz2Auth,
          body: { code: `IHSAN-FAKE-000${i}` },
        });
        if (res.status === 429) {
          saw429 = true;
          assert.ok(res.headers["retry-after"], "429 must include Retry-After header");
          break;
        }
      }
      assert.equal(saw429, true, "Rate limiter should trigger 429 after exceeding limit");
    });

    await test("9. Strict CORS rejects untrusted origins (403) and permits explicit allowlist", async () => {
      const blocked = await req(baseUrl, "GET", "/api/healthz", {
        headers: { Origin: "https://evil.example.com" },
      });
      assert.equal(blocked.status, 403);
      assert.equal(blocked.headers["access-control-allow-origin"], undefined);
      assert.equal(blocked.headers["access-control-allow-credentials"], undefined);

      const allowed = await req(baseUrl, "GET", "/api/healthz", {
        headers: { Origin: "https://ihsan.allowed.test" },
      });
      assert.equal(allowed.status, 200);
      assert.equal(allowed.headers["access-control-allow-origin"], "https://ihsan.allowed.test");
      assert.equal(allowed.headers["access-control-allow-credentials"], "true");

      // Same-origin request matches server host
      const sameOrigin = await req(baseUrl, "GET", "/api/healthz", {
        headers: { Origin: baseUrl },
      });
      assert.equal(sameOrigin.status, 200);
    });

    await test("10. Session status authorization, URL preservation, and terminal state enforcement", async () => {
      // Qari2 is now actively connected to Hafiz1 (from Test 7) — schedule a Video call sitting
      const meetingLink = "https://meet.google.com/ihs-keep-url";
      const sRes = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-20",
          scheduledTime: "07:00",
          portionText: "Para 9 · Al-A'raf",
          mode: "Video call",
          meetingUrl: meetingLink,
        },
      });
      assert.equal(sRes.status, 201);
      const sId = sRes.body.session.id;

      // Hafiz1 cannot mark their own session completed
      const hafizPatch = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: hafiz1Auth,
        body: { status: "completed" },
      });
      assert.equal(hafizPatch.status, 403);

      // Qari1 (not owner of this session) gets 404
      const otherQariPatch = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari1Auth,
        body: { status: "cancelled" },
      });
      assert.equal(otherQariPatch.status, 404);

      // Owning connected Qari2 completes session WITHOUT sending meetingUrl -> meetingUrl MUST be preserved
      const completeRes = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { status: "completed" },
      });
      assert.equal(completeRes.status, 200);
      assert.equal(completeRes.body.session.status, "completed");
      assert.equal(completeRes.body.session.meetingUrl, meetingLink);

      // Completed session is terminal: attempting to cancel or edit returns 409
      const invalidAfterComplete = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { status: "cancelled" },
      });
      assert.equal(invalidAfterComplete.status, 409);

      // Schedule a second Video call session and cancel it -> meetingUrl MUST be preserved, and cancelled is terminal
      const s2Res = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-21",
          scheduledTime: "07:00",
          portionText: "Para 10 · Al-Anfal",
          mode: "Video call",
          meetingUrl: "https://zoom.us/j/1234567890",
        },
      });
      assert.equal(s2Res.status, 201);
      const s2Id = s2Res.body.session.id;

      const cancelRes = await req(baseUrl, "PATCH", `/api/qari/sessions/${s2Id}`, {
        authId: qari2Auth,
        body: { status: "cancelled" },
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.body.session.status, "cancelled");
      assert.equal(cancelRes.body.session.meetingUrl, "https://zoom.us/j/1234567890");

      const invalidAfterCancel = await req(baseUrl, "PATCH", `/api/qari/sessions/${s2Id}`, {
        authId: qari2Auth,
        body: { status: "scheduled" },
      });
      assert.equal(invalidAfterCancel.status, 409);

      const earlier = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-20",
          scheduledTime: "06:30",
          portionText: "Earlier on the same day",
          mode: "In person",
        },
      });
      assert.equal(earlier.status, 201);
      const earlierComplete = await req(baseUrl, "PATCH", `/api/qari/sessions/${earlier.body.session.id}`, {
        authId: qari2Auth,
        body: { status: "completed" },
      });
      assert.equal(earlierComplete.status, 200);

      const upcoming = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-22",
          scheduledTime: "07:00",
          portionText: "Still scheduled",
          mode: "In person",
        },
      });
      assert.equal(upcoming.status, 201);

      const qariRefresh = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
      assert.equal(qariRefresh.status, 200);
      const student = qariRefresh.body.students.find((s: any) => s.id === hafiz1Id);
      assert.ok(student);
      assert.equal(student.latestCompletedSession.id, sId);
      assert.equal(student.latestCompletedSession.status, "completed");
      assert.deepEqual(student.upcomingSessions.map((s: any) => s.id), [upcoming.body.session.id]);

      const hafizRefresh = await req(baseUrl, "GET", "/api/hafiz/overview", { authId: hafiz1Auth });
      assert.equal(hafizRefresh.status, 200);
      const latestCompleted = hafizRefresh.body.sessions.filter((s: any) => s.status === "completed").at(-1);
      assert.equal(latestCompleted.id, sId);
    });

    await test("11. Distributed PostgreSQL rate limiting persists across independent Express instances", async () => {
      // Spin up a second independent Express instance (simulating Autoscale horizontal replica)
      const app2 = createApp({
        disableClerkMiddleware: true,
        disableLogging: true,
        trustProxyHops: 1,
        authResolver: (r) => {
          const h = r.headers["x-test-auth-user"];
          return typeof h === "string" && h.length > 0 ? h : null;
        },
        inviteRedeemLimit: { windowMs: 60_000, maxRequests: 6 },
      });
      const server2 = http.createServer(app2);
      await new Promise<void>((resolve) => server2.listen(0, "127.0.0.1", resolve));
      const { port: port2 } = server2.address() as AddressInfo;
      const baseUrl2 = `http://127.0.0.1:${port2}`;

      try {
        // hafiz2Auth already exhausted its 6-request window on Instance 1 in Test 8;
        // Instance 2 MUST immediately reject with 429 from shared PostgreSQL state!
        const resFromInstance2 = await req(baseUrl2, "POST", "/api/invitations/redeem", {
          authId: hafiz2Auth,
          body: { code: "IHSAN-FAKE-9999" },
        });
        assert.equal(resFromInstance2.status, 429);
        assert.ok(resFromInstance2.headers["retry-after"]);
      } finally {
        server2.close();
      }
    });

    await test("12. Empty and partial PATCH session requests enforce strict validation", async () => {
      const sRes = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-22",
          scheduledTime: "07:30",
          portionText: "Para 11 · At-Tawbah",
          mode: "Video call",
          meetingUrl: "https://meet.google.com/ihs-orig-aaa",
        },
      });
      assert.equal(sRes.status, 201);
      const sId = sRes.body.session.id;

      // Empty PATCH body must be rejected (400) without mutating
      const emptyPatch = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: {},
      });
      assert.equal(emptyPatch.status, 400);

      // Explicit null meetingUrl on a Video call session must be rejected (400)
      const nullUrlVideo = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { meetingUrl: null },
      });
      assert.equal(nullUrlVideo.status, 400);

      // Partial PATCH updating only meetingUrl preserves status='scheduled'
      const updateUrl = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { meetingUrl: "https://zoom.us/j/9876543210" },
      });
      assert.equal(updateUrl.status, 200);
      assert.equal(updateUrl.body.session.status, "scheduled");
      assert.equal(updateUrl.body.session.meetingUrl, "https://zoom.us/j/9876543210");
    });

    await test("13. Newly connected Qari cannot see previous teacher's private assignment or assessment notes", async () => {
      // Qari2 is now connected to Hafiz1, who previously received Para 8 notes & assignment from Qari1
      const listRes = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
      assert.equal(listRes.status, 200);
      const h1FromList = listRes.body.students.find((s: any) => s.id === hafiz1Id);
      assert.ok(h1FromList, "Hafiz1 must appear in Qari2's student list");
      assert.equal(h1FromList.activeAssignment, null, "Qari2 must not see Qari1's active assignment");
      assert.equal(h1FromList.paras[8].status, "weak", "Para status stays visible");
      assert.equal(h1FromList.paras[8].feedback.tajwid, "", "Qari2 must not see Qari1's private Tajwid note");
      assert.equal(h1FromList.paras[8].focus, "", "Qari2 must not see Qari1's private focus note");

      const detailRes = await req(baseUrl, "GET", `/api/qari/students/${hafiz1Id}`, {
        authId: qari2Auth,
      });
      assert.equal(detailRes.status, 200);
      assert.equal(detailRes.body.assignments.length, 0, "Qari2 must not see Qari1's assignments");
      assert.equal(detailRes.body.paras[8].feedback.tajwid, "");

      // Meanwhile Hafiz1 retains their full personal history from Qari1!
      const h1Overview = await req(baseUrl, "GET", "/api/hafiz/overview", { authId: hafiz1Auth });
      assert.equal(h1Overview.status, 200);
      assert.equal(h1Overview.body.paras[8].feedback.tajwid, "Let qalqalah settle cleanly.");
      assert.equal(h1Overview.body.assignmentHistory.length, 1);
      assert.equal(h1Overview.body.assignmentHistory[0].privateNote, "Prepare calmly before Thursday.");
    });

    await test("14. Rate-limit concurrency (exact bound) and indexed global cleanup of inactive expired buckets", async () => {
      const burstApp = createApp({
        disableClerkMiddleware: true,
        disableLogging: true,
        trustProxyHops: 1,
        authResolver: (r) => {
          const h = r.headers["x-test-auth-user"];
          return typeof h === "string" && h.length > 0 ? h : null;
        },
        inviteRedeemLimit: { windowMs: 60_000, maxRequests: 3 },
      });
      const burstServer = http.createServer(burstApp);
      await new Promise<void>((resolve) => burstServer.listen(0, "127.0.0.1", resolve));
      const { port: burstPort } = burstServer.address() as AddressInfo;
      const burstUrl = `http://127.0.0.1:${burstPort}`;

      try {
        // Clear hafiz1Auth's prior rate-limit events from earlier test groups so burst starts at 0/3
        await db
          .delete(rateLimitEventsTable)
          .where(like(rateLimitEventsTable.bucketKey, `%${hafiz1Auth}%`));

        // Fire 8 concurrent requests from hafiz1Auth against maxRequests=3
        const burstResults = await Promise.all(
          Array.from({ length: 8 }, (_, i) =>
            req(burstUrl, "POST", "/api/invitations/redeem", {
              authId: hafiz1Auth,
              body: { code: `IHSAN-BRST-000${i}` },
            }),
          ),
        );
        const limitedCount = burstResults.filter((r) => r.status === 429).length;
        const allowedCount = burstResults.filter((r) => r.status !== 429).length;
        assert.equal(allowedCount, 3, "Advisory lock must allow exactly maxRequests=3 under concurrency");
        assert.equal(limitedCount, 5, "Remaining 5 concurrent requests must receive 429");
      } finally {
        burstServer.close();
      }

      // Seed expired rows for an inactive bucket and verify bounded global cleanup removes them.
      // Each new limiter also starts an un-awaited background sweep on its first request, which may
      // delete these rows before the explicit call does. So assert the final database state (expired
      // rows gone, fresh rows kept), not how many rows this one call happened to delete.
      const staleBucket = `invite_redeem:${runId}_inactive_user:127.0.0.1`;
      const freshBucket = `invite_redeem:${runId}_recent_user:127.0.0.1`;
      const staleTime = new Date(Date.now() - 2 * 60 * 60 * 1000);
      await db.insert(rateLimitEventsTable).values([
        { bucketKey: staleBucket, createdAt: staleTime },
        { bucketKey: staleBucket, createdAt: staleTime },
        { bucketKey: freshBucket, createdAt: new Date() },
      ]);

      const removed = await cleanupExpiredRateLimitEvents(60 * 60 * 1000, 100);
      assert.ok(Number.isInteger(removed) && removed >= 0 && removed <= 100, "cleanup stays within its batch bound");

      const remaining = await db
        .select()
        .from(rateLimitEventsTable)
        .where(eq(rateLimitEventsTable.bucketKey, staleBucket));
      assert.equal(remaining.length, 0, "Bounded global cleanup must remove expired inactive bucket rows");

      const kept = await db
        .select()
        .from(rateLimitEventsTable)
        .where(eq(rateLimitEventsTable.bucketKey, freshBucket));
      assert.equal(kept.length, 1, "Rows inside the retention window must be kept");
    });

    await test("15. Qari dashboard reads one snapshot: a sitting completed mid-refresh is never both upcoming and completed", async () => {
      // Qari2 is actively connected to Hafiz1 (Test 7). Cancel their remaining scheduled sittings so the
      // race sitting is guaranteed to be in the (limit 3) upcoming list, and date it after every
      // completed sitting so that, once completed, it is the latest completed one.
      for (let i = 0; i < 10; i++) {
        const list = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
        const pending = list.body.students.find((s: any) => s.id === hafiz1Id)?.upcomingSessions ?? [];
        if (pending.length === 0) break;
        for (const p of pending) {
          const cancel = await req(baseUrl, "PATCH", `/api/qari/sessions/${p.id}`, {
            authId: qari2Auth,
            body: { status: "cancelled" },
          });
          assert.equal(cancel.status, 200);
        }
      }
      const created = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: { scheduledDate: "2027-01-10", scheduledTime: "08:00", portionText: "Snapshot race", mode: "In person" },
      });
      assert.equal(created.status, 201);
      const raceId: string = created.body.session.id;

      // Deterministic interleaving, enforced at the PostgreSQL client rather than by timing:
      //   1. the refresh's "upcoming sittings" read runs and returns (sitting still scheduled);
      //   2. the refresh's "latest completed sitting" read is held before it is sent;
      //   3. meanwhile the Qari completes the sitting through the real PATCH endpoint (committed);
      //   4. the held read is released.
      // Separate statements with separate snapshots would now report the sitting in both lists.
      const clientProto = (pool as unknown as { Client: { prototype: { query: (...args: any[]) => any } } }).Client
        .prototype;
      const originalQuery = clientProto.query;
      let armed = true;
      let sawUpcomingRead = false;
      let heldCompletedRead = false;
      let markUpcomingReturned!: () => void;
      const upcomingReturned = new Promise<void>((resolve) => (markUpcomingReturned = resolve));
      const completionCommitted = upcomingReturned.then(async () => {
        const done = await req(baseUrl, "PATCH", `/api/qari/sessions/${raceId}`, {
          authId: qari2Auth,
          body: { status: "completed" },
        });
        assert.equal(done.status, 200, "completion during the refresh must succeed");
      });

      const isDashboardSessionRead = (text: string, params: unknown[], status: string) =>
        armed &&
        /^\s*select/i.test(text) &&
        text.includes('from "revision_sessions"') &&
        params.includes(hafiz1Id) &&
        params.includes(qari2Id) &&
        params.includes(status);

      clientProto.query = function (this: unknown, config: any, values?: any, callback?: any) {
        const text: string = typeof config === "string" ? config : (config?.text ?? "");
        const params: unknown[] = Array.isArray(values) ? values : (config?.values ?? []);

        if (isDashboardSessionRead(text, params, "scheduled")) {
          sawUpcomingRead = true;
          if (typeof callback === "function") {
            return originalQuery.call(this, config, values, (err: unknown, res: unknown) => {
              callback(err, res);
              markUpcomingReturned();
            });
          }
          const result = originalQuery.call(this, config, values);
          result.then(markUpcomingReturned, markUpcomingReturned);
          return result;
        }

        if (isDashboardSessionRead(text, params, "completed")) {
          armed = false;
          heldCompletedRead = true;
          const release = completionCommitted.catch(() => undefined);
          if (typeof callback === "function") {
            void release.then(() => originalQuery.call(this, config, values, callback));
            return undefined;
          }
          return release.then(() => originalQuery.call(this, config, values));
        }

        return originalQuery.call(this, config, values, callback);
      };

      let racedRefresh: TestResponse;
      try {
        racedRefresh = await Promise.race([
          req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth }),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error("raced refresh timed out")), 15_000)),
        ]);
        await completionCommitted;
      } finally {
        clientProto.query = originalQuery;
      }

      assert.ok(sawUpcomingRead && heldCompletedRead, "the interleaving was not exercised");
      assert.equal(racedRefresh.status, 200);
      const raced = racedRefresh.body.students.find((s: any) => s.id === hafiz1Id);
      assert.ok(raced);
      const inUpcoming = raced.upcomingSessions.some((s: any) => s.id === raceId);
      const isLatestCompleted = raced.latestCompletedSession?.id === raceId;
      assert.ok(
        !(inUpcoming && isLatestCompleted),
        "the same sitting was returned as both upcoming and latest completed",
      );
      assert.ok(inUpcoming, "the refresh reflects the snapshot taken before the completion committed");

      // The next refresh sees the committed completion, and only as completed.
      const after = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
      const settled = after.body.students.find((s: any) => s.id === hafiz1Id);
      assert.equal(settled.latestCompletedSession?.id, raceId);
      assert.ok(!settled.upcomingSessions.some((s: any) => s.id === raceId));

      // The Hafiz dashboard derives both lists from one statement, so it is consistent too.
      const hafizView = await req(baseUrl, "GET", "/api/hafiz/overview", { authId: hafiz1Auth });
      const raceRows = hafizView.body.sessions.filter((s: any) => s.id === raceId);
      assert.equal(raceRows.length, 1);
      assert.equal(raceRows[0].status, "completed");
    });

    await test("16. Transaction runner always releases its connection, including when BEGIN fails", async () => {
      // One-connection pool whose client fails the next BEGIN or ROLLBACK on demand. Any connection
      // leaked by a failed transaction makes the following checkout time out.
      const PoolClass = (pool as any).constructor;
      const BaseClient = (pool as any).Client;
      let failNext: "begin" | "rollback" | null = null;
      class FaultInjectingClient extends BaseClient {
        query(config: any, values?: any, callback?: any) {
          const text: string = typeof config === "string" ? config : (config?.text ?? "");
          if (failNext && new RegExp(`^\\s*${failNext}\\b`, "i").test(text)) {
            const failed = failNext;
            failNext = null;
            return Promise.reject(new Error(`injected ${failed.toUpperCase()} failure`));
          }
          return super.query(config, values, callback);
        }
      }
      const singlePool = new PoolClass({
        connectionString: process.env.DATABASE_URL,
        max: 1,
        connectionTimeoutMillis: 2000,
        Client: FaultInjectingClient,
      });
      const runSingle = createTransactionRunner(singlePool);
      // drizzle wraps driver errors (DrizzleQueryError) and keeps the original in `cause`.
      const causedBy = (pattern: RegExp) => (err: unknown) => {
        for (let e: any = err; e; e = e.cause) if (pattern.test(String(e.message))) return true;
        return false;
      };
      const snapshot = { isolationLevel: "repeatable read", accessMode: "read only" } as const;
      const checkoutSucceeds = async () => {
        const client = await singlePool.connect();
        client.release();
      };

      try {
        // BEGIN fails: the error surfaces, the connection is destroyed (not left checked out), next checkout succeeds.
        failNext = "begin";
        await assert.rejects(runSingle(async () => "unreachable", snapshot), causedBy(/injected BEGIN failure/));
        assert.equal(singlePool.totalCount, 0, "connection that failed BEGIN must be released and discarded");
        await checkoutSucceeds();

        // The callback throws and ROLLBACK succeeds: the caller sees the callback's error, the clean connection is reused.
        await assert.rejects(
          runSingle(async (tx) => {
            await tx.execute(sql`select 1`);
            throw new Error("callback failure");
          }, snapshot),
          causedBy(/^callback failure$/),
        );
        assert.equal(singlePool.totalCount, 1);
        assert.equal(singlePool.idleCount, 1, "cleanly rolled-back connection returns to the pool");

        // ROLLBACK fails: the connection's state is unknown, so it is discarded; next checkout succeeds.
        failNext = "rollback";
        await assert.rejects(
          runSingle(async () => {
            throw new Error("callback failure before broken rollback");
          }, snapshot),
          causedBy(/injected ROLLBACK failure/),
        );
        assert.equal(singlePool.totalCount, 0, "connection that failed ROLLBACK must be discarded");
        await checkoutSucceeds();

        // Snapshot guarantees are unchanged: the runner opens REPEATABLE READ, READ ONLY transactions.
        const settings = await runSingle(
          (tx) =>
            tx.execute(
              sql`select current_setting('transaction_isolation') as iso, current_setting('transaction_read_only') as ro`,
            ),
          snapshot,
        );
        assert.equal(settings.rows[0].iso, "repeatable read");
        assert.equal(settings.rows[0].ro, "on");
        await assert.rejects(
          runSingle((tx) => tx.execute(sql`create temporary table ihsan_write_probe (id int)`), snapshot),
          causedBy(/read-only transaction/),
        );
        assert.equal(singlePool.idleCount, 1);
      } finally {
        await singlePool.end();
      }

      // The shared pool is not exhausted by the app's own transactions after the suite.
      const sharedCheck = await Promise.race([
        pool.connect().then((c) => (c.release(), "ok")),
        new Promise((resolve) => setTimeout(() => resolve("timeout"), 3000)),
      ]);
      assert.equal(sharedCheck, "ok");
      assert.equal(pool.waitingCount, 0);
    });

    await test("17. A connection dropped by the server fails the request without crashing the process", async () => {
      // Real server-side terminations (pg_terminate_backend), not injected errors. Without a listener,
      // node-postgres's 'error' event would throw and end this test process, failing the whole suite.
      const AdminClient = (pool as any).Client;
      const admin = new AdminClient({ connectionString: process.env.DATABASE_URL });
      await admin.connect();
      const terminate = (pid: number) => admin.query("select pg_terminate_backend($1)", [pid]);
      const causedBy = (pattern: RegExp) => (err: unknown) => {
        const chain: string[] = [];
        for (let e: any = err; e; e = e.cause) chain.push(String(e.message).split("\n")[0]);
        if (chain.some((m) => pattern.test(m))) return true;
        throw new assert.AssertionError({ message: `unexpected error chain: ${chain.join(" <- ")}` });
      };

      try {
        assert.ok(pool.listenerCount("error") > 0, "shared pool must handle errors from idle connections");

        // 1. The backend is terminated while the transaction is running a statement.
        let txPid = 0;
        let kill: Promise<unknown> = Promise.resolve();
        await assert.rejects(
          runInTransaction(async (tx) => {
            txPid = Number((await tx.execute(sql`select pg_backend_pid() as pid`)).rows[0].pid);
            const sleeping = tx.execute(sql`select pg_sleep(5)`);
            kill = new Promise((resolve) => setTimeout(resolve, 200)).then(() => terminate(txPid));
            await sleeping;
          }),
          // Depending on platform timing the caller sees the server's termination notice, a reset
          // socket, or drizzle's failed ROLLBACK on the dead connection (which replaces the original).
          causedBy(/terminating connection|Connection terminated|not queryable|ECONNRESET/i),
        );
        await kill;
        // The broken connection was discarded: the next transaction runs on a different backend.
        const next = await runInTransaction((tx) => tx.execute(sql`select pg_backend_pid() as pid`));
        assert.notEqual(Number(next.rows[0].pid), txPid, "a dropped connection must not be reused");

        // 2. An idle pooled connection is terminated by the server.
        const idle = await pool.connect();
        const idlePid = Number((await idle.query("select pg_backend_pid() as pid")).rows[0].pid);
        idle.release();
        await terminate(idlePid);
        await new Promise((resolve) => setTimeout(resolve, 300));
        const ok = await db.execute(sql`select 1 as ok`);
        assert.equal(ok.rows[0].ok, 1, "the pool recovers with a new connection");

        // 3. The API keeps serving after both drops.
        const health = await req(baseUrl, "GET", "/api/healthz");
        assert.equal(health.status, 200);
        const dashboard = await req(baseUrl, "GET", "/api/qari/students", { authId: qari2Auth });
        assert.equal(dashboard.status, 200);
      } finally {
        await admin.end();
      }
    });
  } finally {
    server.close();
    // Clean up test rows (cascades clean links, codes, assessments, assignments, sessions, roadmap, reflections)
    await db.delete(usersTable).where(inArray(usersTable.authProviderId, allTestAuthIds));
    await db.delete(rateLimitEventsTable).where(like(rateLimitEventsTable.bucketKey, `%${runId}%`));
  }

  const failed = results.filter((r) => !r.passed);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
