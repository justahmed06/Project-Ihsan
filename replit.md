# Project Ihsan

Project Ihsan (إحسان) is a human-led Quran revision platform connecting Huffaz with Qaris for lifelong Hifz retention, structured revision, and Ramadan preparation.

## Current Stage

Interactive, mobile-first frontend visual prototype and reusable design system (awaiting Product Owner approval before backend, database, or authentication implementation).

## Run & Operate

- `artifacts/ihsan: web` workflow — run the Project Ihsan prototype (preview path `/`)
- `pnpm --filter @workspace/ihsan run typecheck` — typecheck the web prototype
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, Framer Motion, Wouter, Lucide icons, shadcn/ui primitives
- Typography: Plus Jakarta Sans (English) and Noto Naskh Arabic (Arabic)
- Prototype state: Client-side React Context backed by `localStorage` (`artifacts/ihsan/src/state/ihsan-store.tsx`)

## Where things live

- `artifacts/ihsan/src/design-system/` — reusable design tokens (`tokens.ts`) and domain UI components (`StatusBadge.tsx`, `ParaTile.tsx`, `SectionHeader.tsx`, `DemoBanner.tsx`, `EmptyState.tsx`, `SessionItem.tsx`, `PrivateNote.tsx`, `RetentionStrip.tsx`)
- `artifacts/ihsan/src/data/paras.ts` — 30-Para catalog with Arabic names, transliterations, and Surah ranges
- `artifacts/ihsan/src/state/ihsan-store.tsx` — shared fictional demonstration data and live client-side state
- `artifacts/ihsan/src/pages/` — Welcome (`welcome.tsx`), Hafiz Strength Map (`hafiz.tsx`), Revision Roadmap (`roadmap.tsx`), Qari Circle (`qari.tsx`), Teacher-Led Assessment (`assess.tsx`), and Design System (`design-system.tsx`)
- `artifacts/ihsan/src/index.css` — semantic color tokens and font configuration

## Architecture decisions

- Frontend-only prototype phase: no authentication, database, payments, or external APIs until the visual prototype and design system are approved.
- Every Para classification (Strong, Revise, Weak, Unassessed) pairs color with a distinct geometric indicator and written label for accessibility.
- Strictly no spiritual scores, public rankings, streaks, or guilt-inducing notifications.
