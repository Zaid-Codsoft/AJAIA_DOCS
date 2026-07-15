# Ajaia Docs — Project Memory & Progress Tracker

> Living document. Updated as work progresses. Tracks decisions, status, and next steps.

## 1. What we're building

A lightweight collaborative document editor ("Ajaia Docs") inspired by Google Docs, per `detail.md`.
Core capabilities: document creation/editing (rich text), file upload/import, sharing, persistence,
plus engineering quality (tests, validation, docs, deployment readiness).

## 2. Tech decisions (and why)

| Area | Choice | Why |
|------|--------|-----|
| Framework | Next.js 14 (App Router) + TypeScript | One deployable full-stack unit; API routes + React together |
| Editor | TipTap (ProseMirror) | Batteries-included rich text: bold/italic/underline/headings/lists; JSON persistence |
| DB / ORM | Supabase Postgres + Prisma | Managed Postgres via pooler (txn mode runtime, session mode migrations); started on SQLite, migrated to Supabase |
| Styling | TailwindCSS | Fast, clean, modern UI |
| Auth | Cookie-based mock auth + seeded users | Brief explicitly allows mocked/seeded auth; keeps scope tight |
| Tests | Vitest | Fast; unit-test access-control logic (the risky part) |

## 3. Data model

- **User**: id, name, email
- **Document**: id, title, content (TipTap JSON), ownerId, createdAt, updatedAt
- **Share**: id, documentId, userId, permission (VIEW | EDIT)  — unique (documentId, userId)
- **Attachment** (stretch): id, documentId, filename, mimeType, size, data

## 4. Scope decisions

**In scope (depth):** rich-text editing + autosave, import from .txt/.md/.docx, sharing with
VIEW/EDIT permissions, owned-vs-shared distinction, persistence, access control + tests.

**Deliberately deprioritized:** real-time OT/CRDT co-editing (indicators only if time), password
auth, granular org RBAC. Rationale: highest effort / lowest marginal value in a 4–6h timebox.

## 5. Progress log

- [x] Environment setup — installed Node v24.18, npm 11.16, Git 2.55 via winget (none were present)
- [x] Created this memory tracker
- [x] Scaffold Next.js 14 + TS + Tailwind (App Router, src dir, @/* alias)
- [x] Prisma schema + SQLite + seed (pinned Prisma v6.19 for stability; permission is String, SQLite has no enums)
- [x] DB pushed + seeded (users: alice/bob/carol @ajaia.test; 2 sample docs w/ shares)
- [x] Access-control logic (`src/lib/access.ts`) + import logic (`src/lib/import.ts`) — pure/testable
- [x] Mock auth helper (`src/lib/auth.ts`, cookie `ajaia_uid`)
- [ ] API routes (auth, users, documents CRUD, shares, import)
- [ ] TipTap editor (toolbar, autosave, rename)
- [ ] Dashboard (owned vs shared), login, share dialog
- [ ] Vitest tests (access control + import)
- [ ] README + architecture note + AI workflow note + SUBMISSION.md
- [ ] Deployment config + verify production build

- [x] Migrated DB from SQLite to **Supabase Postgres** (Prisma `provider = postgresql`, added `directUrl`)
- [x] Wired Supabase keys into `.env` + `src/lib/supabase.ts` (server client), installed `@supabase/supabase-js`
- [x] Pushed schema to Supabase + seeded; verified full E2E flow (auth/CRUD/share/access-control) against Postgres
- [x] Removed Docker path (per request); deployment guide now Vercel + Supabase
- [x] Production build passes on Supabase config

- [x] Added real auth: email/password **registration + login** (bcrypt via `bcryptjs`), cookie session
  - `User.passwordHash` (nullable → demo accounts keep one-click login); `/api/auth/register`; login supports `{email,password}` and demo `{userId}`
  - New helpers: `src/lib/password.ts`, `src/lib/validation.ts` (+ `validation.test.ts`, now 29 tests)
  - Login page rebuilt: Sign in / Create account tabs + demo quick-login
  - `/api/users` restricted to demo accounts (no passwordHash) to avoid leaking registered users; ShareDialog now shares by email input (demo emails as datalist suggestions)
  - Verified E2E: register→create→edit→share, re-login, wrong password 401, duplicate email 409

- [x] **Professional UI redesign** (production-ready look)
  - Design system in `tailwind.config.ts`: `brand` indigo palette, custom shadows (soft/card/lift), fade/scale animations, Geist font family
  - Global styles refined (`globals.css`): background, scrollbars, selection, richer TipTap prose typography
  - Brand: `Logo` component (gradient feather/quill mark — nods to spoonbill + writing), `app/icon.svg` favicon, metadata title template
  - Login: split-screen brand hero + auth card. Dashboard: sticky header w/ avatar dropdown, search, gradient doc cards, empty states. Editor: refined top bar, save-status dot, paper surface. Share dialog + 404 + no-access polished.
  - Build clean; login/dashboard/editor verified 200 with new markup

### Supabase connection (configured)
- Project ref: `ntnsijnqethvximubbtg`, region `ap-southeast-1`.
- `DATABASE_URL` = transaction pooler `:6543?pgbouncer=true`; `DIRECT_URL` = session pooler `:5432`.
- DB password contains `@` → URL-encoded as `%40` in the connection strings.

### Key learnings
- TipTap v3 StarterKit already bundles Underline (do NOT register separately → duplicate error).
- Document content stored as HTML string (portable, simple import/export).
- winget-installed toolchain needs PATH refresh from Machine+User env in each new shell.
- Cookie `secure` must derive from request protocol, not NODE_ENV, or login breaks over HTTP.
- Prisma engine DLL gets file-locked by a running Next server → stop the app server before `prisma generate`.
- Only kill app `node` procs (next/npm), never Cursor's TypeScript language-server node procs.

## 6. How to run (filled in as built)

_TBD — see README.md once scaffolded._

## 7. Open questions / risks

- Actual live deployment requires reviewer/owner hosting account (Vercel/Render/Neon). We ship
  turnkey config + instructions; note this in SUBMISSION.md.
- SQLite on serverless is ephemeral — document Postgres swap for real deploys.
