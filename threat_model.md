# Threat Model

## Project Overview

Project Ihsan is a multi-user Quran revision platform. The production application is a React/Vite client and an Express 5 API backed by PostgreSQL (Drizzle ORM), with Clerk-managed authentication. A Hafiz may connect to one active Qari using a single-use invitation; Qaris can support multiple Huffaz. The project is not currently published. A separate interactive prototype uses fictional browser-local data, and a design-system showcase is not part of the authenticated application.

## Assets

- **Account identity and role** — Clerk subject identifiers and the application's Hafiz/Qari role determine access to all records and actions.
- **Revision records and personal data** — Para statuses, qualitative assessment notes, assignments, meeting links, schedules, profile details, roadmap entries, and private reflections. Reflections are intended to be visible only to their Hafiz author; Qari access is scoped to active connections and their own authored records.
- **Invitation codes and connection state** — A valid single-use code creates a teacher/student relationship and grants the connected Qari scoped access.
- **Application and database credentials** — Clerk secret/publishable configuration and the PostgreSQL connection string enable authentication and access to all stored records.

## Trust Boundaries

- **Browser to API:** Every request and client-supplied identifier/body is untrusted. UI role guards are not authorization; the API must authenticate and authorize each action.
- **API to PostgreSQL:** The API uses a privileged database pool. Queries must be parameterized and scoped to the authenticated user, active connection, or resource owner.
- **API to Clerk:** Clerk session verification establishes the trusted subject. The Clerk proxy is an outbound integration and must not leak its secret or trust caller-controlled forwarding metadata.
- **Hafiz to Qari:** Connection redemption grants limited access. Disconnecting must revoke the former Qari's access, and records/notes from former Qaris must not be exposed to a new Qari.
- **Application to meeting providers:** User-provided meeting URLs are stored and rendered as links; the server must not fetch them. URLs must remain restricted to approved HTTPS providers.
- **Production versus prototype:** The live `/api` endpoints and authenticated React routes are security-sensitive. Demo/localStorage pages, mockup sandbox, and design-system showcase are separate and should be treated as dev or fictional-data surfaces unless production reachability is established.

## Scan Anchors

- API entry and middleware: `artifacts/api-server/src/app.ts`, `artifacts/api-server/src/middlewares/auth.ts`, and `artifacts/api-server/src/middlewares/clerkProxyMiddleware.ts`.
- Sensitive API routes and validation: `artifacts/api-server/src/routes/ihsan.ts` and `artifacts/api-server/src/lib/validation.ts`.
- Data model and migrations: `lib/db/src/schema/ihsan.ts` and `lib/db/migrations/`.
- Client API boundary: `artifacts/ihsan/src/lib/api.ts`; live routes are under `artifacts/ihsan/src/pages/live-*` and `onboarding.tsx`.
- Health endpoint is public. Other application API routes require Clerk authentication; user-specific and Qari routes additionally enforce role, ownership, and/or active connection checks.

## Threat Categories

### Spoofing

An attacker must not forge a Clerk subject or select another account's database identity. Every protected handler must derive its subject from verified Clerk authentication, and role must come from the server-side user record. Invitation codes must be unpredictable, single-use, expiring, and rate-limited.

### Tampering and Elevation of Privilege

A Hafiz can modify only their own profile, roadmap, and reflections. A Qari can access or change a Hafiz's records only while an active link exists, and must not modify another Qari's authored resources or change role/owner fields through mass assignment. Connection and session state transitions must preserve the intended authorization and terminal-state rules.

### Information Disclosure

List and detail queries must be scoped to the requesting user or active Qari/Hafiz relationship. Private reflections must never be returned to Qaris. A new Qari must not receive former Qaris' private qualitative notes or assignments. Responses and logs must not disclose credentials or unrelated user records.

### Denial of Service

Request bodies, untrusted input, database waits, and expensive list operations must be bounded. Public or easily replicated account actions, especially invitation redemption, require effective rate limiting that resists trivial key rotation and does not exhaust the database pool.

### External Service and Transport Security

The server must not fetch user-supplied meeting links. Application-controlled outbound connections must use TLS with certificate validation, and secrets must remain server-side. Replit-managed ingress TLS is outside application control.
