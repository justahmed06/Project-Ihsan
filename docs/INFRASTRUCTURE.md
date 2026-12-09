# Project Ihsan v1.0 — Infrastructure & Portability Guide

This document describes the runtime requirements, environment variables, database migrations, and security boundaries needed to run Project Ihsan on Replit or migrate it to any standard Node.js + PostgreSQL hosting provider.

## Runtime & Development Environment Requirements

- **Supported Development Environments:** Replit (NixOS Linux), native Linux, macOS, or Windows via **WSL2 (Ubuntu/Debian)**. Native Windows cmd/PowerShell is intentionally unsupported because the workspace `preinstall` hook and build scripts rely on POSIX `sh` and Linux-native pnpm binaries. Contributors on Windows should run inside WSL2 rather than introducing Windows-specific script forks.
- **Node.js:** 22+ (tested on Node.js 24)
- **Package Manager:** pnpm 10+ (workspace monorepo; always use `pnpm install --frozen-lockfile` in CI)
- **Database:** PostgreSQL 15+ (uses `gen_random_uuid()`, partial unique indexes, `TIMESTAMPTZ`, and `pg_advisory_xact_lock` for distributed rate limiting)
- **Authentication:** Clerk (`@clerk/react` on frontend, `@clerk/express` on backend) — provisioned automatically on Replit, or pluggable with any external Clerk instance outside Replit.

## Required Environment Variables

### API Server (`artifacts/api-server`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string (`postgresql://user:pass@host:5432/db`) |
| `PORT` | Yes | HTTP port bound by the Express server |
| `CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key for token verification |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key for server-side session verification |
| `ALLOWED_ORIGINS` | Optional | Comma-separated explicit HTTPS origins allowed for cross-origin API requests (same-origin requests and Replit's own domains are permitted automatically; all other cross-origin requests are rejected with 403) |
| `TRUST_PROXY_HOPS` | Optional | Number of trusted reverse proxy hops (`1` by default on Replit; set `0` if running directly without a proxy). Never trusts arbitrary spoofed `X-Forwarded-For` headers. |

### Web Frontend (`artifacts/ihsan`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | Yes (dev) | Vite dev server port |
| `BASE_PATH` | Yes | Mount prefix (default `/` for root deployment) |
| `VITE_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key for browser SDK |
| `VITE_CLERK_PROXY_URL` | Prod (Replit) | Optional proxy path (empty in dev; auto-populated on Replit publish) |

## Non-Destructive Database Migrations

All schema definitions live in `lib/db/src/schema/ihsan.ts`, with idempotent SQL migrations in `lib/db/migrations/`:

1. `lib/db/migrations/0001_ihsan_v1.sql` — Core 8 tables (`users`, `invitation_codes`, `qari_student_links`, `para_assessments`, `revision_assignments`, `revision_sessions`, `roadmap_items`, `reflections`) plus partial unique index `qari_student_links_one_active_hafiz_idx`.
2. `lib/db/migrations/0002_rate_limiting.sql` — Distributed PostgreSQL rate-limiting table (`rate_limit_events`) with `rate_limit_events_bucket_created_idx` (per-bucket sliding window) and `rate_limit_events_created_at_idx` (bounded global cleanup across inactive user/IP keys).

- **On Replit:** Development schema changes are applied non-destructively (`CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`). All objects are standard PostgreSQL tables and B-tree/partial indexes with zero Publish-unsupported objects (no custom functions, triggers, domains, or role changes). When publishing, Replit diffs the development schema against production automatically without dropping tables.
- **Outside Replit (Neon, RDS, Railway, Render, Fly.io):** Apply migrations in order via `psql "$DATABASE_URL" -f lib/db/migrations/0001_ihsan_v1.sql && psql "$DATABASE_URL" -f lib/db/migrations/0002_rate_limiting.sql` or `drizzle-kit push`.
- **Connection Pool & Lock Contention Bounds:** `lib/db/src/index.ts` configures bounded `pg.Pool` timeouts (`max=15`, `connectionTimeoutMillis=5000`, `idleTimeoutMillis=30000`, `statement_timeout=10000`, configurable via `PG_POOL_MAX`, `PG_CONNECTION_TIMEOUT_MS`, `PG_IDLE_TIMEOUT_MS`, `PG_STATEMENT_TIMEOUT_MS`). The distributed rate limiter sets transaction-local `lock_timeout=2000ms` and `statement_timeout=3000ms`, failing closed with `503` + `Retry-After` if lock contention exceeds bounds.

## Security & Privacy Guarantees

1. **Server-Side RBAC & Identity:** Every protected API endpoint verifies the Clerk session server-side and loads the user's immutable v1.0 role (`hafiz` or `qari`) from PostgreSQL. Client-supplied user IDs or roles are never trusted.
2. **One Active Qari per Hafiz:** Enforced at both the application transaction level and PostgreSQL level via partial unique index `qari_student_links_one_active_hafiz_idx` (`WHERE status = 'active'`).
3. **Atomic Single-Use Invitation Codes:** Codes use 8 bytes of cryptographic randomness, expire after 7 days, can be revoked by the Qari, are redeemed atomically inside a PostgreSQL transaction, and are protected by sliding-window rate limiting (429 with `Retry-After`).
4. **Immediate Access Revocation:** Disconnecting sets `qari_student_links.status = 'disconnected'`, immediately returning 403 on all Qari routes while preserving the Hafiz's complete Para assessment, assignment, session, roadmap, and reflection history.
5. **Private Reflections:** Scoped strictly to `hafiz` accounts (`req.ihsanUser.id`) and never returned on any Qari endpoint.
6. **External Meeting URL Safety:** Meeting links are validated syntactically against an HTTPS allowlist (`zoom.us`, `*.zoom.us`, `meet.google.com`, `teams.microsoft.com`, `teams.live.com`, `meet.jit.si`, `whereby.com`, `wa.me`, `call.whatsapp.com`, `webex.com`, `*.webex.com`). The server never fetches user-supplied URLs.
7. **Demo Isolation & Cache Clearing:** Fictional demo data is strictly client-only (`localStorage`) with zero authenticated API calls. Signing out or switching accounts immediately clears the TanStack Query cache (`queryClient.clear()`).

## Estimated Infrastructure Costs (Replit Built-In Stack)

- **Development / Buildathon:** $0 extra (development PostgreSQL is free; Replit-managed Clerk Auth is currently free).
- **Production Hosting (Replit Autoscale):** $2/month base fee + $0.60 per million compute units + $0.40 per million requests (scales to zero when idle; deducted from monthly credits first).
- **Production PostgreSQL:** $0.16 per compute hour + $0.35 per GiB/month storage (deducted from monthly credits first).
- **External Meeting Links:** $0 (uses Qaris' existing Zoom, Google Meet, Teams, or WhatsApp links).
