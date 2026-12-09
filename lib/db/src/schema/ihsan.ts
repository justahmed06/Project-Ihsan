import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const usersTable = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  authProviderId: text("auth_provider_id").notNull().unique(),
  role: text("role").notNull(), // "hafiz" | "qari"
  displayName: text("display_name").notNull(),
  city: text("city").notNull().default(""),
  focusTag: text("focus_tag").notNull().default("Fluency"),
  ramadanStartDate: text("ramadan_start_date").notNull().default("2027-02-18"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const invitationCodesTable = pgTable(
  "invitation_codes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qariId: uuid("qari_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    code: text("code").notNull().unique(),
    status: text("status").notNull().default("active"), // "active" | "redeemed" | "revoked" | "expired"
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    redeemedByHafizId: uuid("redeemed_by_hafiz_id").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("invitation_codes_qari_idx").on(table.qariId)],
);

export const qariStudentLinksTable = pgTable(
  "qari_student_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    qariId: uuid("qari_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("active"), // "active" | "disconnected"
    connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
    disconnectedAt: timestamp("disconnected_at", { withTimezone: true }),
    disconnectedByUserId: uuid("disconnected_by_user_id").references(() => usersTable.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    uniqueIndex("qari_student_links_one_active_hafiz_idx")
      .on(table.hafizId)
      .where(sql`${table.status} = 'active'`),
    index("qari_student_links_qari_status_idx").on(table.qariId, table.status),
  ],
);

export const paraAssessmentsTable = pgTable(
  "para_assessments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    paraNumber: integer("para_number").notNull(),
    status: text("status").notNull().default("unassessed"), // "strong" | "revise" | "weak" | "unassessed"
    lastHeardAt: text("last_heard_at"),
    assessedByQariId: uuid("assessed_by_qari_id").references(() => usersTable.id, {
      onDelete: "set null",
    }),
    assessedByQariName: text("assessed_by_qari_name"),
    tajwidNote: text("tajwid_note").notNull().default(""),
    fluencyNote: text("fluency_note").notNull().default(""),
    mutashabihatNote: text("mutashabihat_note").notNull().default(""),
    revisionFocus: text("revision_focus").notNull().default(""),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("para_assessments_hafiz_para_idx").on(table.hafizId, table.paraNumber),
  ],
);

export const revisionAssignmentsTable = pgTable(
  "revision_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    qariId: uuid("qari_id").references(() => usersTable.id, { onDelete: "set null" }),
    qariName: text("qari_name").notNull(),
    paraNumber: integer("para_number").notNull(),
    portionText: text("portion_text").notNull(),
    privateNote: text("private_note").notNull().default(""),
    isActive: boolean("is_active").notNull().default(true),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("revision_assignments_hafiz_active_idx").on(table.hafizId, table.isActive)],
);

export const revisionSessionsTable = pgTable(
  "revision_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    qariId: uuid("qari_id").references(() => usersTable.id, { onDelete: "set null" }),
    qariName: text("qari_name").notNull(),
    scheduledDate: text("scheduled_date").notNull(),
    scheduledTime: text("scheduled_time").notNull(),
    portionText: text("portion_text").notNull(),
    mode: text("mode").notNull(), // "Video call" | "In person"
    meetingUrl: text("meeting_url"),
    status: text("status").notNull().default("scheduled"), // "scheduled" | "completed" | "cancelled"
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("revision_sessions_hafiz_date_idx").on(table.hafizId, table.scheduledDate),
    index("revision_sessions_qari_date_idx").on(table.qariId, table.scheduledDate),
  ],
);

export const roadmapItemsTable = pgTable(
  "roadmap_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    weekOffset: integer("week_offset").notNull().default(0),
    dayLabel: text("day_label").notNull(),
    paraNumber: integer("para_number").notNull(),
    portionText: text("portion_text").notNull(),
    prepared: boolean("prepared").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("roadmap_items_hafiz_idx").on(table.hafizId)],
);

export const reflectionsTable = pgTable(
  "reflections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    hafizId: uuid("hafiz_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    bodyText: text("body_text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("reflections_hafiz_idx").on(table.hafizId)],
);

export const rateLimitEventsTable = pgTable(
  "rate_limit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bucketKey: text("bucket_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("rate_limit_events_bucket_created_idx").on(table.bucketKey, table.createdAt),
    index("rate_limit_events_created_at_idx").on(table.createdAt),
  ],
);

export type IhsanUser = typeof usersTable.$inferSelect;
export type InvitationCode = typeof invitationCodesTable.$inferSelect;
export type QariStudentLink = typeof qariStudentLinksTable.$inferSelect;
export type ParaAssessment = typeof paraAssessmentsTable.$inferSelect;
export type RevisionAssignment = typeof revisionAssignmentsTable.$inferSelect;
export type RevisionSession = typeof revisionSessionsTable.$inferSelect;
export type RoadmapItemRow = typeof roadmapItemsTable.$inferSelect;
export type ReflectionRow = typeof reflectionsTable.$inferSelect;
export type RateLimitEventRow = typeof rateLimitEventsTable.$inferSelect;
