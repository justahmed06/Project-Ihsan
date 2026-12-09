import express, { type Express, type Request } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";
import { createApiRouter } from "./routes";
import type { IhsanRouterOptions } from "./routes/ihsan";
import { logger } from "./lib/logger";

export interface CreateAppOptions extends IhsanRouterOptions {
  disableClerkMiddleware?: boolean;
  disableLogging?: boolean;
  allowedOrigins?: string[];
  trustProxyHops?: number | false;
}

function buildAllowedOrigins(explicitOrigins?: string[]): Set<string> {
  const allowed = new Set<string>();

  const addOrigin = (raw?: string) => {
    if (!raw) return;
    const trimmed = raw.trim().replace(/\/+$/, "");
    if (!trimmed) return;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        allowed.add(parsed.origin.toLowerCase());
      }
    } catch {
      // ignore malformed origin entries
    }
  };

  if (explicitOrigins) {
    for (const o of explicitOrigins) addOrigin(o);
  }

  if (process.env.ALLOWED_ORIGINS) {
    for (const o of process.env.ALLOWED_ORIGINS.split(",")) {
      addOrigin(o);
    }
  }

  // Replit environment domains (development & published)
  if (process.env.REPLIT_DEV_DOMAIN) {
    addOrigin(`https://${process.env.REPLIT_DEV_DOMAIN}`);
  }
  if (process.env.REPLIT_DOMAINS) {
    for (const domain of process.env.REPLIT_DOMAINS.split(",")) {
      const clean = domain.trim();
      if (clean) addOrigin(`https://${clean}`);
    }
  }

  return allowed;
}

function isSameOriginRequest(req: Request, origin: string): boolean {
  const host = req.get("host");
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

function resolveTrustProxy(override?: number | false): number | false {
  if (override !== undefined) return override;
  const envVal = process.env.TRUST_PROXY_HOPS;
  if (envVal !== undefined) {
    const parsed = Number.parseInt(envVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      return parsed === 0 ? false : parsed;
    }
  }
  // Replit routes traffic through a single managed reverse proxy hop.
  // Never use `trust proxy: true` (which blindly trusts any client-supplied X-Forwarded-For).
  return process.env.REPL_ID ? 1 : false;
}

export function createApp(options: CreateAppOptions = {}): Express {
  const app: Express = express();

  app.set("trust proxy", resolveTrustProxy(options.trustProxyHops));

  if (!options.disableLogging) {
    app.use(
      pinoHttp({
        logger,
        serializers: {
          req(req) {
            return {
              id: req.id,
              method: req.method,
              url: req.url?.split("?")[0],
            };
          },
          res(res) {
            return {
              statusCode: res.statusCode,
            };
          },
        },
      }),
    );
  }

  if (!options.disableClerkMiddleware) {
    app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
  }

  const allowedOrigins = buildAllowedOrigins(options.allowedOrigins);

  // Strict same-origin or explicit allowlist CORS policy (never unrestricted origin: true)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (!origin) {
      return next();
    }

    const normalized = origin.toLowerCase();
    const isAllowed = allowedOrigins.has(normalized) || isSameOriginRequest(req, origin);

    if (!isAllowed) {
      return res.status(403).json({ error: "Origin not allowed by CORS policy." });
    }

    return cors({
      origin,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type"],
    })(req, res, next);
  });

  app.use(express.json({ limit: "256kb" }));
  app.use(express.urlencoded({ extended: true }));

  if (!options.disableClerkMiddleware) {
    app.use(
      clerkMiddleware((req) => ({
        publishableKey: publishableKeyFromHost(
          getClerkProxyHost(req) ?? "",
          process.env.CLERK_PUBLISHABLE_KEY,
        ),
      })),
    );
  }

  app.use("/api", createApiRouter(options));

  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error({ err }, "Unhandled API error");
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}

const app: Express = createApp();
export default app;
