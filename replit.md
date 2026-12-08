# Project Ihsan

Project Ihsan (إحسان) is a human-led Quran revision platform connecting Huffaz with Qaris for lifelong Hifz retention, structured revision, and Ramadan preparation.

## Current Stage

v1.0 Full-Stack Multi-User Web Application (ready for acceptance testing; not yet published).

## Run & Operate

- `artifacts/api-server: API Server` workflow — Express API + Clerk proxy (`/api/*`)
- `artifacts/ihsan: web` workflow — Project Ihsan React + Vite frontend (`/`)
- `artifacts/ihsan-design-system: web` workflow — Reusable Project Ihsan Design System showcase
- `pnpm run typecheck` — full TypeScript check across all packages
- `pnpm --filter @workspace/api-server run test` — automated E2E backend & security test suite

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Backend: Express 5, Drizzle ORM, PostgreSQL 15+, Zod validation, Replit-managed Clerk Auth (`@clerk/express`)
- Frontend: React + Vite, Tailwind CSS v4, `@clerk/react` + `@clerk/themes`, TanStack Query, Framer Motion, Wouter, Lucide icons, shadcn/ui primitives
- Typography: Plus Jakarta Sans (English) and Noto Naskh Arabic (Arabic)

## Where things live

- `lib/db/src/schema/ihsan.ts` — Drizzle PostgreSQL schema (8 tables + partial unique index enforcing one active Qari per Hafiz)
- `lib/db/migrations/0001_ihsan_v1.sql` — idempotent non-destructive SQL migration
- `artifacts/api-server/src/routes/ihsan.ts` — authenticated Hafiz & Qari API endpoints with server-side RBAC, atomic invite redemption, rate limiting, and immediate access revocation
- `artifacts/api-server/src/lib/validation.ts` — Zod schemas, HTTPS meeting provider allowlist, invite code generator, rate limiter
- `artifacts/api-server/src/__tests__/ihsan-e2e.test.ts` — automated E2E backend & security tests
- `artifacts/ihsan/src/pages/` — Live pages (`onboarding.tsx`, `live-hafiz.tsx`, `live-roadmap.tsx`, `live-qari.tsx`, `live-assess.tsx`) + isolated Demo Mode pages (`welcome.tsx`, `hafiz.tsx`, `roadmap.tsx`, `qari.tsx`, `assess.tsx`, `design-system.tsx`)
- `docs/INFRASTRUCTURE.md` — environment variables, non-destructive migration guide, security boundaries, portability, and estimated hosting costs

## Architecture decisions

- One active Qari per Hafiz (enforced via transaction + PostgreSQL partial unique index); Qaris support multiple Huffaz.
- Strictly no spiritual scores, public rankings, streaks, AI recitation analysis, payments, or built-in video conferencing.
- Demo Mode is strictly client-only (`localStorage`) and isolated from authenticated APIs; logout/account switch clears `queryClient`.
