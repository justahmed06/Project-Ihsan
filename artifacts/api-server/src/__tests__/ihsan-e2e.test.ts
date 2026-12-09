import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { eq, inArray, like } from "drizzle-orm";
import { db, usersTable, invitationCodesTable, rateLimitEventsTable } from "@workspace/db";
import { createApp } from "../app";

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

    await test("10. Session status authorization (completed/cancelled) enforces active Qari ownership", async () => {
      // Qari2 is now actively connected to Hafiz1 (from Test 7) — schedule a sitting
      const sRes = await req(baseUrl, "POST", `/api/qari/students/${hafiz1Id}/sessions`, {
        authId: qari2Auth,
        body: {
          scheduledDate: "2026-12-20",
          scheduledTime: "07:00",
          portionText: "Para 9 · Al-A'raf",
          mode: "In person",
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

      // Owning connected Qari2 can mark completed and cancel
      const completeRes = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { status: "completed" },
      });
      assert.equal(completeRes.status, 200);
      assert.equal(completeRes.body.session.status, "completed");

      const cancelRes = await req(baseUrl, "PATCH", `/api/qari/sessions/${sId}`, {
        authId: qari2Auth,
        body: { status: "cancelled" },
      });
      assert.equal(cancelRes.status, 200);
      assert.equal(cancelRes.body.session.status, "cancelled");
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
