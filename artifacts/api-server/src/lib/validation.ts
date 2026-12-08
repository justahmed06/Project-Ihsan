import crypto from "node:crypto";
import { z } from "zod";
import type { Request, Response, NextFunction } from "express";

export const ROLES = ["hafiz", "qari"] as const;
export type UserRole = (typeof ROLES)[number];

export const PARA_STATUSES = ["strong", "revise", "weak", "unassessed"] as const;
export type ParaStatus = (typeof PARA_STATUSES)[number];

export const FOCUS_TAGS = [
  "Mutashabihat",
  "Fluency",
  "Tajwid",
  "Ramadan preparation",
] as const;

export const SESSION_MODES = ["Video call", "In person"] as const;
export const SESSION_STATUSES = ["scheduled", "completed", "cancelled"] as const;

/**
 * Supported external HTTPS meeting providers.
 * Server NEVER fetches or resolves user-provided URLs — validation is purely syntactic.
 */
const ALLOWED_MEETING_HOSTS = new Set([
  "zoom.us",
  "meet.google.com",
  "teams.microsoft.com",
  "teams.live.com",
  "meet.jit.si",
  "whereby.com",
  "wa.me",
  "call.whatsapp.com",
  "webex.com",
]);

const ALLOWED_MEETING_SUFFIXES = [".zoom.us", ".webex.com"];

export function validateMeetingUrl(raw: string): { ok: true; normalized: string } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: "Meeting URL cannot be empty." };
  }
  if (trimmed.length > 500) {
    return { ok: false, reason: "Meeting URL is too long." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Meeting URL must be a valid HTTPS link." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, reason: "Meeting URL must use HTTPS." };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Meeting URL must not contain embedded credentials." };
  }

  const host = parsed.hostname.toLowerCase();
  const allowed =
    ALLOWED_MEETING_HOSTS.has(host) ||
    ALLOWED_MEETING_SUFFIXES.some((suffix) => host.endsWith(suffix) && host.length > suffix.length);

  if (!allowed) {
    return {
      ok: false,
      reason:
        "Unsupported meeting provider. Use an HTTPS link from Zoom, Google Meet, Microsoft Teams, Jitsi Meet, Whereby, WhatsApp, or Webex.",
    };
  }

  return { ok: true, normalized: parsed.toString() };
}

export const meetingUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null))
  .superRefine((val, ctx) => {
    if (val === null) return;
    const check = validateMeetingUrl(val);
    if (!check.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.reason });
    }
  });

export const onboardingSchema = z.object({
  role: z.enum(ROLES),
  displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  city: z.string().trim().max(80).optional().default(""),
  focusTag: z.enum(FOCUS_TAGS).optional().default("Fluency"),
});

export const updateProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().max(80).optional(),
  focusTag: z.enum(FOCUS_TAGS).optional(),
  ramadanStartDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
});

export const redeemInviteSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Enter a valid invitation code")
    .max(40)
    .transform((v) => v.toUpperCase()),
});

export const createInviteSchema = z.object({
  expiresInDays: z.number().int().min(1).max(14).optional().default(7),
});

export const assessParaSchema = z.object({
  status: z.enum(PARA_STATUSES),
  lastHeardAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .nullable()
    .optional(),
  tajwidNote: z.string().trim().max(1000).optional().default(""),
  fluencyNote: z.string().trim().max(1000).optional().default(""),
  mutashabihatNote: z.string().trim().max(1000).optional().default(""),
  revisionFocus: z.string().trim().max(500).optional().default(""),
});

export const createAssignmentSchema = z.object({
  paraNumber: z.number().int().min(1).max(30),
  portionText: z.string().trim().min(2, "Enter the revision portion").max(240),
  privateNote: z.string().trim().max(1000).optional().default(""),
});

export const createSessionSchema = z
  .object({
    scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format"),
    scheduledTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
    portionText: z.string().trim().min(2).max(240),
    mode: z.enum(SESSION_MODES),
    meetingUrl: meetingUrlSchema,
  })
  .superRefine((data, ctx) => {
    if (data.mode === "Video call" && !data.meetingUrl) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["meetingUrl"],
        message: "Video call sessions require a valid HTTPS meeting link.",
      });
    }
  });

export const updateSessionSchema = z.object({
  status: z.enum(SESSION_STATUSES).optional(),
  meetingUrl: meetingUrlSchema,
});

export const createRoadmapItemSchema = z.object({
  weekOffset: z.union([z.literal(0), z.literal(1)]).default(0),
  dayLabel: z.string().trim().min(2).max(40),
  paraNumber: z.number().int().min(1).max(30),
  portionText: z.string().trim().min(2).max(240),
});

export const updateRoadmapItemSchema = z.object({
  prepared: z.boolean(),
});

export const createReflectionSchema = z.object({
  bodyText: z.string().trim().min(2, "Reflection cannot be empty").max(2000),
});

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Crockford-like unambiguous chars

export function generateInviteCode(): string {
  const bytes = crypto.randomBytes(8);
  let chars = "";
  for (let i = 0; i < 8; i++) {
    chars += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return `IHSAN-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyFn?: (req: Request) => string;
}

export function createRateLimiter({ windowMs, maxRequests, keyFn }: RateLimiterOptions) {
  const buckets = new Map<string, number[]>();

  const middleware = (req: Request, res: Response, next: NextFunction) => {
    const key = keyFn ? keyFn(req) : `${req.authProviderId ?? "anon"}:${req.ip ?? "unknown"}`;
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        error: "Too many requests. Please wait before trying again.",
        retryAfterSec,
      });
    }

    recent.push(now);
    buckets.set(key, recent);
    return next();
  };

  middleware.reset = () => buckets.clear();
  return middleware;
}
