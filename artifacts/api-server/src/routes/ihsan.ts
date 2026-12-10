import { Router, type IRouter } from "express";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import {
  db,
  runInTransaction,
  usersTable,
  invitationCodesTable,
  qariStudentLinksTable,
  paraAssessmentsTable,
  revisionAssignmentsTable,
  revisionSessionsTable,
  roadmapItemsTable,
  reflectionsTable,
  type ParaAssessment,
} from "@workspace/db";
import {
  createRequireAuth,
  requireOnboardedUser,
  requireRole,
  requireActiveStudentLink,
  type AuthResolver,
} from "../middlewares/auth";
import {
  onboardingSchema,
  updateProfileSchema,
  createInviteSchema,
  redeemInviteSchema,
  assessParaSchema,
  createAssignmentSchema,
  createSessionSchema,
  updateSessionSchema,
  createRoadmapItemSchema,
  updateRoadmapItemSchema,
  createReflectionSchema,
  generateInviteCode,
  createPgRateLimiter,
} from "../lib/validation";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Builds the 30-Para map. When viewerQariId is provided (Qari routes), previous teachers'
 * private qualitative notes are redacted while preserving Para status and lastHeardAt.
 * On Hafiz routes, viewerQariId is omitted so the Hafiz keeps full access to their history.
 */
function buildThirtyParasMap(rows: ParaAssessment[], viewerQariId?: string) {
  const byNumber = new Map(rows.map((r) => [r.paraNumber, r]));
  const result: Record<
    number,
    {
      paraNumber: number;
      status: "strong" | "revise" | "weak" | "unassessed";
      lastHeardAt: string | null;
      assessedByQariName: string | null;
      feedback: { tajwid: string; fluency: string; mutashabihat: string };
      focus: string;
      updatedAt: string | null;
    }
  > = {};

  for (let i = 1; i <= 30; i++) {
    const row = byNumber.get(i);
    const hideOtherQariNotes =
      Boolean(viewerQariId && row?.assessedByQariId && row.assessedByQariId !== viewerQariId);

    result[i] = {
      paraNumber: i,
      status: (row?.status as "strong" | "revise" | "weak" | "unassessed") ?? "unassessed",
      lastHeardAt: row?.lastHeardAt ?? null,
      assessedByQariName: hideOtherQariNotes ? null : (row?.assessedByQariName ?? null),
      feedback: hideOtherQariNotes
        ? { tajwid: "", fluency: "", mutashabihat: "" }
        : {
            tajwid: row?.tajwidNote ?? "",
            fluency: row?.fluencyNote ?? "",
            mutashabihat: row?.mutashabihatNote ?? "",
          },
      focus: hideOtherQariNotes ? "" : (row?.revisionFocus ?? ""),
      updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
    };
  }
  return result;
}

export interface IhsanRouterOptions {
  authResolver?: AuthResolver;
  inviteRedeemLimit?: { windowMs: number; maxRequests: number };
}

export function createIhsanRouter(options: IhsanRouterOptions = {}): IRouter {
  const router: IRouter = Router();
  const requireAuth = createRequireAuth(options.authResolver);

  const redeemLimiter = createPgRateLimiter({
    prefix: "invite_redeem",
    ...(options.inviteRedeemLimit ?? { windowMs: 15 * 60 * 1000, maxRequests: 10 }),
  });
  const createInviteLimiter = createPgRateLimiter({
    prefix: "invite_create",
    windowMs: 60 * 60 * 1000,
    maxRequests: 25,
  });

  // ── Auth & Onboarding ──────────────────────────────────────────────────────

  router.get("/me", requireAuth, async (req, res, next) => {
    try {
      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.authProviderId, req.authProviderId!))
        .limit(1);

      return res.json({
        authenticated: true,
        user: user ?? null,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/onboarding", requireAuth, async (req, res, next) => {
    try {
      const parsed = onboardingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
      }

      const [existing] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.authProviderId, req.authProviderId!))
        .limit(1);

      if (existing) {
        return res.status(409).json({
          error: "Account is already onboarded. Role cannot be changed in v1.0.",
          user: existing,
        });
      }

      const [created] = await db
        .insert(usersTable)
        .values({
          authProviderId: req.authProviderId!,
          role: parsed.data.role,
          displayName: parsed.data.displayName,
          city: parsed.data.city,
          focusTag: parsed.data.focusTag,
        })
        .returning();

      return res.status(201).json({ user: created });
    } catch (err) {
      return next(err);
    }
  });

  router.patch("/me", requireAuth, requireOnboardedUser, async (req, res, next) => {
    try {
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid profile update" });
      }

      const updates: Partial<typeof usersTable.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (parsed.data.displayName !== undefined) updates.displayName = parsed.data.displayName;
      if (parsed.data.city !== undefined) updates.city = parsed.data.city;
      if (parsed.data.focusTag !== undefined) updates.focusTag = parsed.data.focusTag;
      if (parsed.data.ramadanStartDate !== undefined) {
        updates.ramadanStartDate = parsed.data.ramadanStartDate;
      }

      const [updated] = await db
        .update(usersTable)
        .set(updates)
        .where(eq(usersTable.id, req.ihsanUser!.id))
        .returning();

      return res.json({ user: updated });
    } catch (err) {
      return next(err);
    }
  });

  // ── Invitation Codes (Consent-Based Connections) ───────────────────────────

  router.post(
    "/invitations",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    createInviteLimiter,
    async (req, res, next) => {
      try {
        const parsed = createInviteSchema.safeParse(req.body ?? {});
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
        }

        const expiresAt = new Date(Date.now() + parsed.data.expiresInDays * 24 * 60 * 60 * 1000);
        const code = generateInviteCode();

        const [created] = await db
          .insert(invitationCodesTable)
          .values({
            qariId: req.ihsanUser!.id,
            code,
            status: "active",
            expiresAt,
          })
          .returning();

        return res.status(201).json({ invitation: created });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.get(
    "/invitations",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    async (req, res, next) => {
      try {
        const now = new Date();
        // Lazily mark expired active codes
        await db
          .update(invitationCodesTable)
          .set({ status: "expired" })
          .where(
            and(
              eq(invitationCodesTable.qariId, req.ihsanUser!.id),
              eq(invitationCodesTable.status, "active"),
              sql`${invitationCodesTable.expiresAt} <= ${now}`,
            ),
          );

        const codes = await db
          .select()
          .from(invitationCodesTable)
          .where(eq(invitationCodesTable.qariId, req.ihsanUser!.id))
          .orderBy(desc(invitationCodesTable.createdAt))
          .limit(30);

        return res.json({ invitations: codes });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/invitations/:id/revoke",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "");
        if (!UUID_REGEX.test(id)) {
          return res.status(400).json({ error: "Invalid invitation ID" });
        }

        const [revoked] = await db
          .update(invitationCodesTable)
          .set({ status: "revoked", revokedAt: new Date() })
          .where(
            and(
              eq(invitationCodesTable.id, id),
              eq(invitationCodesTable.qariId, req.ihsanUser!.id),
              eq(invitationCodesTable.status, "active"),
            ),
          )
          .returning();

        if (!revoked) {
          return res.status(404).json({ error: "Active invitation not found." });
        }

        return res.json({ invitation: revoked });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/invitations/redeem",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    redeemLimiter,
    async (req, res, next) => {
      try {
        const parsed = redeemInviteSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid code" });
        }

        const hafizId = req.ihsanUser!.id;
        const code = parsed.data.code;

        const outcome = await runInTransaction(async (tx) => {
          // 1. Enforce strictly one active Qari per Hafiz
          const [existingActive] = await tx
            .select()
            .from(qariStudentLinksTable)
            .where(
              and(
                eq(qariStudentLinksTable.hafizId, hafizId),
                eq(qariStudentLinksTable.status, "active"),
              ),
            )
            .limit(1);

          if (existingActive) {
            return { kind: "already_connected" as const };
          }

          // 2. Atomic single-use redemption: only succeeds if status='active' AND not expired
          const now = new Date();
          const [claimed] = await tx
            .update(invitationCodesTable)
            .set({
              status: "redeemed",
              redeemedByHafizId: hafizId,
              redeemedAt: now,
            })
            .where(
              and(
                eq(invitationCodesTable.code, code),
                eq(invitationCodesTable.status, "active"),
                gt(invitationCodesTable.expiresAt, now),
              ),
            )
            .returning();

          if (!claimed) {
            return { kind: "invalid_or_expired" as const };
          }

          if (claimed.qariId === hafizId) {
            throw new Error("SELF_CONNECTION_FORBIDDEN");
          }

          // 3. Create active connection (also guarded by partial unique index on hafiz_id)
          const [link] = await tx
            .insert(qariStudentLinksTable)
            .values({
              qariId: claimed.qariId,
              hafizId,
              status: "active",
            })
            .returning();

          const [qari] = await tx
            .select({
              id: usersTable.id,
              displayName: usersTable.displayName,
              city: usersTable.city,
            })
            .from(usersTable)
            .where(eq(usersTable.id, claimed.qariId))
            .limit(1);

          return { kind: "connected" as const, link, qari };
        });

        if (outcome.kind === "already_connected") {
          return res.status(409).json({
            error: "You already have an active Qari connection. Disconnect first before joining a new Qari.",
          });
        }
        if (outcome.kind === "invalid_or_expired") {
          return res.status(400).json({
            error: "This invitation code is invalid, expired, revoked, or has already been used.",
          });
        }

        return res.status(201).json({
          connection: {
            linkId: outcome.link!.id,
            connectedAt: outcome.link!.connectedAt,
            qari: outcome.qari,
          },
        });
      } catch (err: any) {
        if (err?.code === "23505") {
          return res.status(409).json({
            error: "You already have an active Qari connection.",
          });
        }
        return next(err);
      }
    },
  );

  // ── Mutual Disconnection (Immediately Revokes Teacher Access, Preserves History) ──

  router.post(
    "/connections/:linkId/disconnect",
    requireAuth,
    requireOnboardedUser,
    async (req, res, next) => {
      try {
        const linkId = String(req.params.linkId ?? "");
        if (!UUID_REGEX.test(linkId)) {
          return res.status(400).json({ error: "Invalid connection ID" });
        }

        const userId = req.ihsanUser!.id;
        const [link] = await db
          .select()
          .from(qariStudentLinksTable)
          .where(eq(qariStudentLinksTable.id, linkId))
          .limit(1);

        if (!link) {
          return res.status(404).json({ error: "Connection not found." });
        }
        if (link.hafizId !== userId && link.qariId !== userId) {
          return res.status(403).json({ error: "Not authorized to disconnect this link." });
        }
        if (link.status !== "active") {
          return res.status(409).json({ error: "Connection is already disconnected." });
        }

        const [updated] = await db
          .update(qariStudentLinksTable)
          .set({
            status: "disconnected",
            disconnectedAt: new Date(),
            disconnectedByUserId: userId,
          })
          .where(
            and(eq(qariStudentLinksTable.id, linkId), eq(qariStudentLinksTable.status, "active")),
          )
          .returning();

        return res.json({ disconnected: true, link: updated });
      } catch (err) {
        return next(err);
      }
    },
  );

  // ── Hafiz Private Routes ───────────────────────────────────────────────────

  router.get(
    "/hafiz/overview",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const hafizId = req.ihsanUser!.id;

        const [activeLinks, paraRows, assignments, sessions, roadmap, reflections] =
          await Promise.all([
            db
              .select({
                linkId: qariStudentLinksTable.id,
                connectedAt: qariStudentLinksTable.connectedAt,
                qariId: usersTable.id,
                qariName: usersTable.displayName,
                qariCity: usersTable.city,
              })
              .from(qariStudentLinksTable)
              .innerJoin(usersTable, eq(usersTable.id, qariStudentLinksTable.qariId))
              .where(
                and(
                  eq(qariStudentLinksTable.hafizId, hafizId),
                  eq(qariStudentLinksTable.status, "active"),
                ),
              )
              .limit(1),
            db.select().from(paraAssessmentsTable).where(eq(paraAssessmentsTable.hafizId, hafizId)),
            db
              .select()
              .from(revisionAssignmentsTable)
              .where(eq(revisionAssignmentsTable.hafizId, hafizId))
              .orderBy(desc(revisionAssignmentsTable.assignedAt))
              .limit(15),
            db
              .select()
              .from(revisionSessionsTable)
              .where(eq(revisionSessionsTable.hafizId, hafizId))
              .orderBy(
                revisionSessionsTable.scheduledDate,
                revisionSessionsTable.scheduledTime,
                revisionSessionsTable.createdAt,
                revisionSessionsTable.id,
              ),
            db
              .select()
              .from(roadmapItemsTable)
              .where(eq(roadmapItemsTable.hafizId, hafizId))
              .orderBy(roadmapItemsTable.weekOffset, roadmapItemsTable.createdAt),
            db
              .select()
              .from(reflectionsTable)
              .where(eq(reflectionsTable.hafizId, hafizId))
              .orderBy(desc(reflectionsTable.createdAt))
              .limit(50),
          ]);

        const activeConnection = activeLinks[0]
          ? {
              linkId: activeLinks[0].linkId,
              connectedAt: activeLinks[0].connectedAt,
              qari: {
                id: activeLinks[0].qariId,
                displayName: activeLinks[0].qariName,
                city: activeLinks[0].qariCity,
              },
            }
          : null;

        const activeAssignment = assignments.find((a) => a.isActive) ?? null;

        return res.json({
          profile: req.ihsanUser,
          activeConnection,
          paras: buildThirtyParasMap(paraRows),
          activeAssignment,
          assignmentHistory: assignments,
          sessions,
          roadmap,
          reflections,
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/hafiz/roadmap",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const parsed = createRoadmapItemSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
        }

        const [item] = await db
          .insert(roadmapItemsTable)
          .values({
            hafizId: req.ihsanUser!.id,
            weekOffset: parsed.data.weekOffset,
            dayLabel: parsed.data.dayLabel,
            paraNumber: parsed.data.paraNumber,
            portionText: parsed.data.portionText,
          })
          .returning();

        return res.status(201).json({ item });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.patch(
    "/hafiz/roadmap/:id",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "");
        if (!UUID_REGEX.test(id)) {
          return res.status(400).json({ error: "Invalid roadmap item ID" });
        }
        const parsed = updateRoadmapItemSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: "Invalid update" });
        }

        const [updated] = await db
          .update(roadmapItemsTable)
          .set({ prepared: parsed.data.prepared })
          .where(
            and(eq(roadmapItemsTable.id, id), eq(roadmapItemsTable.hafizId, req.ihsanUser!.id)),
          )
          .returning();

        if (!updated) {
          return res.status(404).json({ error: "Roadmap item not found" });
        }

        return res.json({ item: updated });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.delete(
    "/hafiz/roadmap/:id",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "");
        if (!UUID_REGEX.test(id)) {
          return res.status(400).json({ error: "Invalid roadmap item ID" });
        }

        const [deleted] = await db
          .delete(roadmapItemsTable)
          .where(
            and(eq(roadmapItemsTable.id, id), eq(roadmapItemsTable.hafizId, req.ihsanUser!.id)),
          )
          .returning();

        if (!deleted) {
          return res.status(404).json({ error: "Roadmap item not found" });
        }

        return res.json({ deleted: true });
      } catch (err) {
        return next(err);
      }
    },
  );

  // Reflections: strictly accessible ONLY to their Hafiz author
  router.get(
    "/hafiz/reflections",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const reflections = await db
          .select()
          .from(reflectionsTable)
          .where(eq(reflectionsTable.hafizId, req.ihsanUser!.id))
          .orderBy(desc(reflectionsTable.createdAt));

        return res.json({ reflections });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/hafiz/reflections",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const parsed = createReflectionSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid reflection" });
        }

        const [reflection] = await db
          .insert(reflectionsTable)
          .values({
            hafizId: req.ihsanUser!.id,
            bodyText: parsed.data.bodyText,
          })
          .returning();

        return res.status(201).json({ reflection });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.delete(
    "/hafiz/reflections/:id",
    requireAuth,
    requireOnboardedUser,
    requireRole("hafiz"),
    async (req, res, next) => {
      try {
        const id = String(req.params.id ?? "");
        if (!UUID_REGEX.test(id)) {
          return res.status(400).json({ error: "Invalid reflection ID" });
        }

        const [deleted] = await db
          .delete(reflectionsTable)
          .where(and(eq(reflectionsTable.id, id), eq(reflectionsTable.hafizId, req.ihsanUser!.id)))
          .returning();

        if (!deleted) {
          return res.status(404).json({ error: "Reflection not found" });
        }

        return res.json({ deleted: true });
      } catch (err) {
        return next(err);
      }
    },
  );

  // ── Qari Circle & Teacher-Led Assessment Routes ────────────────────────────

  router.get(
    "/qari/students",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    async (req, res, next) => {
      try {
        const qariId = req.ihsanUser!.id;

        // Read the whole dashboard from one PostgreSQL snapshot. Under READ COMMITTED every
        // statement takes its own snapshot, so a sitting completed between the "upcoming" and
        // "latest completed" reads could be returned in both lists. REPEATABLE READ fixes the
        // snapshot at the transaction's first statement; a READ ONLY transaction cannot fail
        // with a serialization error, so no retry is needed.
        const students = await runInTransaction(
          async (tx) => {
            const links = await tx
              .select({
                linkId: qariStudentLinksTable.id,
                connectedAt: qariStudentLinksTable.connectedAt,
                id: usersTable.id,
                displayName: usersTable.displayName,
                city: usersTable.city,
                focusTag: usersTable.focusTag,
              })
              .from(qariStudentLinksTable)
              .innerJoin(usersTable, eq(usersTable.id, qariStudentLinksTable.hafizId))
              .where(
                and(
                  eq(qariStudentLinksTable.qariId, qariId),
                  eq(qariStudentLinksTable.status, "active"),
                ),
              )
              .orderBy(desc(qariStudentLinksTable.connectedAt));

            // A transaction holds a single connection, so its statements are issued one at a time
            // (node-postgres deprecates overlapping queries on one client).
            const result = [];
            for (const s of links) {
              const paraRows = await tx
                .select()
                .from(paraAssessmentsTable)
                .where(eq(paraAssessmentsTable.hafizId, s.id));
              const activeAssignments = await tx
                .select()
                .from(revisionAssignmentsTable)
                .where(
                  and(
                    eq(revisionAssignmentsTable.hafizId, s.id),
                    eq(revisionAssignmentsTable.qariId, qariId),
                    eq(revisionAssignmentsTable.isActive, true),
                  ),
                )
                .orderBy(desc(revisionAssignmentsTable.assignedAt))
                .limit(1);
              const upcomingSessions = await tx
                .select()
                .from(revisionSessionsTable)
                .where(
                  and(
                    eq(revisionSessionsTable.hafizId, s.id),
                    eq(revisionSessionsTable.qariId, qariId),
                    eq(revisionSessionsTable.status, "scheduled"),
                  ),
                )
                .orderBy(revisionSessionsTable.scheduledDate, revisionSessionsTable.scheduledTime)
                .limit(3);
              const completedSessions = await tx
                .select()
                .from(revisionSessionsTable)
                .where(
                  and(
                    eq(revisionSessionsTable.hafizId, s.id),
                    eq(revisionSessionsTable.qariId, qariId),
                    eq(revisionSessionsTable.status, "completed"),
                  ),
                )
                .orderBy(
                  desc(revisionSessionsTable.scheduledDate),
                  desc(revisionSessionsTable.scheduledTime),
                  desc(revisionSessionsTable.createdAt),
                  desc(revisionSessionsTable.id),
                )
                .limit(1);

              result.push({
                linkId: s.linkId,
                connectedAt: s.connectedAt,
                id: s.id,
                displayName: s.displayName,
                city: s.city,
                focusTag: s.focusTag,
                paras: buildThirtyParasMap(paraRows, qariId),
                activeAssignment: activeAssignments[0] ?? null,
                upcomingSessions,
                latestCompletedSession: completedSessions[0] ?? null,
              });
            }
            return result;
          },
          { isolationLevel: "repeatable read", accessMode: "read only" },
        );

        return res.json({ students });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.get(
    "/qari/students/:hafizId",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    requireActiveStudentLink,
    async (req, res, next) => {
      try {
        const hafizId = String(req.params.hafizId);
        const [student] = await db
          .select({
            id: usersTable.id,
            displayName: usersTable.displayName,
            city: usersTable.city,
            focusTag: usersTable.focusTag,
          })
          .from(usersTable)
          .where(eq(usersTable.id, hafizId))
          .limit(1);

        if (!student) {
          return res.status(404).json({ error: "Student not found" });
        }

        const [paraRows, assignments, sessions] = await Promise.all([
          db.select().from(paraAssessmentsTable).where(eq(paraAssessmentsTable.hafizId, hafizId)),
          db
            .select()
            .from(revisionAssignmentsTable)
            .where(
              and(
                eq(revisionAssignmentsTable.hafizId, hafizId),
                eq(revisionAssignmentsTable.qariId, req.ihsanUser!.id),
              ),
            )
            .orderBy(desc(revisionAssignmentsTable.assignedAt))
            .limit(10),
          db
            .select()
            .from(revisionSessionsTable)
            .where(
              and(
                eq(revisionSessionsTable.hafizId, hafizId),
                eq(revisionSessionsTable.qariId, req.ihsanUser!.id),
              ),
            )
            .orderBy(revisionSessionsTable.scheduledDate, revisionSessionsTable.scheduledTime),
        ]);

        // NOTE: Reflections are intentionally NEVER queried or returned on Qari routes.
        // Previous teachers' private assignment and assessment notes are also isolated from new Qaris.
        return res.json({
          linkId: req.activeLinkId,
          student,
          paras: buildThirtyParasMap(paraRows, req.ihsanUser!.id),
          activeAssignment: assignments.find((a) => a.isActive) ?? null,
          assignments,
          sessions,
        });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.put(
    "/qari/students/:hafizId/paras/:paraNumber",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    requireActiveStudentLink,
    async (req, res, next) => {
      try {
        const hafizId = String(req.params.hafizId);
        const paraNumber = Number(req.params.paraNumber);
        if (!Number.isInteger(paraNumber) || paraNumber < 1 || paraNumber > 30) {
          return res.status(400).json({ error: "Para number must be an integer between 1 and 30." });
        }

        const parsed = assessParaSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid assessment" });
        }

        const today = new Date().toISOString().slice(0, 10);
        const lastHeardAt =
          parsed.data.status === "unassessed"
            ? null
            : parsed.data.lastHeardAt ?? today;

        const [saved] = await db
          .insert(paraAssessmentsTable)
          .values({
            hafizId,
            paraNumber,
            status: parsed.data.status,
            lastHeardAt,
            assessedByQariId: req.ihsanUser!.id,
            assessedByQariName: req.ihsanUser!.displayName,
            tajwidNote: parsed.data.tajwidNote,
            fluencyNote: parsed.data.fluencyNote,
            mutashabihatNote: parsed.data.mutashabihatNote,
            revisionFocus: parsed.data.revisionFocus,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: [paraAssessmentsTable.hafizId, paraAssessmentsTable.paraNumber],
            set: {
              status: parsed.data.status,
              lastHeardAt,
              assessedByQariId: req.ihsanUser!.id,
              assessedByQariName: req.ihsanUser!.displayName,
              tajwidNote: parsed.data.tajwidNote,
              fluencyNote: parsed.data.fluencyNote,
              mutashabihatNote: parsed.data.mutashabihatNote,
              revisionFocus: parsed.data.revisionFocus,
              updatedAt: new Date(),
            },
          })
          .returning();

        return res.json({ assessment: saved });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/qari/students/:hafizId/assignments",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    requireActiveStudentLink,
    async (req, res, next) => {
      try {
        const hafizId = String(req.params.hafizId);
        const parsed = createAssignmentSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid assignment" });
        }

        const created = await runInTransaction(async (tx) => {
          await tx
            .update(revisionAssignmentsTable)
            .set({ isActive: false })
            .where(
              and(
                eq(revisionAssignmentsTable.hafizId, hafizId),
                eq(revisionAssignmentsTable.isActive, true),
              ),
            );

          const [row] = await tx
            .insert(revisionAssignmentsTable)
            .values({
              hafizId,
              qariId: req.ihsanUser!.id,
              qariName: req.ihsanUser!.displayName,
              paraNumber: parsed.data.paraNumber,
              portionText: parsed.data.portionText,
              privateNote: parsed.data.privateNote,
              isActive: true,
            })
            .returning();

          return row;
        });

        return res.status(201).json({ assignment: created });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.post(
    "/qari/students/:hafizId/sessions",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    requireActiveStudentLink,
    async (req, res, next) => {
      try {
        const hafizId = String(req.params.hafizId);
        const parsed = createSessionSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid session" });
        }

        const [session] = await db
          .insert(revisionSessionsTable)
          .values({
            hafizId,
            qariId: req.ihsanUser!.id,
            qariName: req.ihsanUser!.displayName,
            scheduledDate: parsed.data.scheduledDate,
            scheduledTime: parsed.data.scheduledTime,
            portionText: parsed.data.portionText,
            mode: parsed.data.mode,
            meetingUrl: parsed.data.meetingUrl ?? null,
            status: "scheduled",
          })
          .returning();

        return res.status(201).json({ session });
      } catch (err) {
        return next(err);
      }
    },
  );

  router.patch(
    "/qari/sessions/:sessionId",
    requireAuth,
    requireOnboardedUser,
    requireRole("qari"),
    async (req, res, next) => {
      try {
        const sessionId = String(req.params.sessionId ?? "");
        if (!UUID_REGEX.test(sessionId)) {
          return res.status(400).json({ error: "Invalid session ID" });
        }

        const parsed = updateSessionSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid session update" });
        }

        if (parsed.data.status === undefined && parsed.data.meetingUrl === undefined) {
          return res.status(400).json({ error: "Provide at least one field to update." });
        }

        const [existing] = await db
          .select()
          .from(revisionSessionsTable)
          .where(
            and(
              eq(revisionSessionsTable.id, sessionId),
              eq(revisionSessionsTable.qariId, req.ihsanUser!.id),
            ),
          )
          .limit(1);

        if (!existing) {
          return res.status(404).json({ error: "Session not found." });
        }

        // Verify teacher still has an active link with this Hafiz
        const [activeLink] = await db
          .select()
          .from(qariStudentLinksTable)
          .where(
            and(
              eq(qariStudentLinksTable.qariId, req.ihsanUser!.id),
              eq(qariStudentLinksTable.hafizId, existing.hafizId),
              eq(qariStudentLinksTable.status, "active"),
            ),
          )
          .limit(1);

        if (!activeLink) {
          return res.status(403).json({
            error: "No active teacher-student connection with this Hafiz.",
          });
        }

        // Completed and cancelled sessions are terminal in v1.0
        if (existing.status === "completed" || existing.status === "cancelled") {
          return res.status(409).json({
            error: `Cannot modify a ${existing.status} session. Completed and cancelled sessions are final.`,
          });
        }

        // Explicit null meetingUrl on a Video call session violates session validation rules
        if (parsed.data.meetingUrl === null && existing.mode === "Video call") {
          return res.status(400).json({
            error: "Video call sessions require a valid HTTPS meeting link.",
          });
        }

        const updates: Partial<typeof revisionSessionsTable.$inferInsert> = {};
        if (parsed.data.status !== undefined) updates.status = parsed.data.status;
        if (parsed.data.meetingUrl !== undefined) updates.meetingUrl = parsed.data.meetingUrl;

        const [updated] = await db
          .update(revisionSessionsTable)
          .set(updates)
          .where(eq(revisionSessionsTable.id, sessionId))
          .returning();

        return res.json({ session: updated });
      } catch (err) {
        return next(err);
      }
    },
  );

  return router;
}
