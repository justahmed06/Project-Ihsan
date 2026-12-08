import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { and, eq } from "drizzle-orm";
import { db, usersTable, qariStudentLinksTable, type IhsanUser } from "@workspace/db";
import type { UserRole } from "../lib/validation";

export type AuthResolver = (req: Request) => string | null;

declare global {
  namespace Express {
    interface Request {
      authProviderId?: string;
      ihsanUser?: IhsanUser;
      activeLinkId?: string;
    }
  }
}

export function defaultClerkAuthResolver(req: Request): string | null {
  try {
    const auth = getAuth(req);
    const userId =
      (auth?.sessionClaims?.userId as string | undefined) || auth?.userId || null;
    return typeof userId === "string" && userId.length > 0 ? userId : null;
  } catch {
    return null;
  }
}

export function createRequireAuth(authResolver: AuthResolver = defaultClerkAuthResolver) {
  return (req: Request, res: Response, next: NextFunction) => {
    const providerId = authResolver(req);
    if (!providerId) {
      return res.status(401).json({ error: "Authentication required" });
    }
    req.authProviderId = providerId;
    return next();
  };
}

export async function requireOnboardedUser(req: Request, res: Response, next: NextFunction) {
  if (!req.authProviderId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.authProviderId, req.authProviderId))
    .limit(1);

  if (!user) {
    return res.status(403).json({
      error: "Complete role onboarding before accessing this resource.",
      code: "ONBOARDING_REQUIRED",
    });
  }

  req.ihsanUser = user;
  return next();
}

export function requireRole(role: UserRole) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.ihsanUser) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (req.ihsanUser.role !== role) {
      return res.status(403).json({
        error: `This resource is restricted to ${role === "qari" ? "Qari" : "Hafiz"} accounts.`,
      });
    }
    return next();
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function requireActiveStudentLink(req: Request, res: Response, next: NextFunction) {
  if (!req.ihsanUser || req.ihsanUser.role !== "qari") {
    return res.status(403).json({ error: "Qari role required" });
  }
  const hafizId = String(req.params.hafizId ?? "");
  if (!UUID_REGEX.test(hafizId)) {
    return res.status(400).json({ error: "Invalid student identifier" });
  }

  const [link] = await db
    .select()
    .from(qariStudentLinksTable)
    .where(
      and(
        eq(qariStudentLinksTable.qariId, req.ihsanUser.id),
        eq(qariStudentLinksTable.hafizId, hafizId),
        eq(qariStudentLinksTable.status, "active"),
      ),
    )
    .limit(1);

  if (!link) {
    return res.status(403).json({
      error: "No active teacher-student connection with this Hafiz.",
    });
  }

  req.activeLinkId = link.id;
  return next();
}
