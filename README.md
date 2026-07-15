# Ajaia Docs

A lightweight collaborative document editor inspired by Google Docs. Create, edit, import,
share, and persist rich-text documents — built as a single full-stack Next.js app.

> Built for the Ajaia product-engineering take-home. See [`ARCHITECTURE.md`](./ARCHITECTURE.md)
> for design decisions and [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) for how AI was used.

---

## Features

- **Accounts** — register with name/email/password (hashed with bcrypt) and sign in, or use a
  one-click **demo account** for quick review. Registered users can do everything demo users can.
- **Document creation & editing** — create, rename, and edit documents in the browser with
  rich-text formatting: **bold**, _italic_, <u>underline</u>, strikethrough, H1–H3 headings,
  bulleted/numbered lists, blockquotes, and undo/redo.
- **Autosave** — changes persist automatically (debounced) with a live "saving / saved" indicator.
- **File import** — upload a `.txt`, `.md`, or `.docx` file to turn it into a new editable document.
- **Sharing** — a document owner can grant another user **Viewer** or **Editor** access.
- **Owned vs. shared** — the dashboard clearly separates *My documents* from *Shared with me*,
  with permission badges.
- **Access control** — enforced on the server: viewers can't edit, non-owners can't share/delete.
- **Persistence** — documents and shares survive refresh (Supabase Postgres via Prisma).

### Supported upload types

`.txt`, `.md` / `.markdown`, `.docx` — up to **5 MB**. Other types are rejected with a clear
message. (`.docx` is converted with [mammoth](https://github.com/mwilliamson/mammoth.js);
Markdown with [marked](https://marked.js.org/).)

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Editor | TipTap (ProseMirror) |
| Database | Supabase Postgres via Prisma ORM |
| Styling | Tailwind CSS |
| Auth | Email/password (bcrypt) + cookie session; demo quick-login |
| Tests | Vitest |

---

## Getting started (local)

**Prerequisites:** Node.js 18.18+ (built and tested on Node 24), npm, and a Supabase project
(Postgres). This build is already wired to a Supabase database.

```bash
# 1. Install dependencies
npm install

# 2. Create your env file and fill in the Supabase connection strings + keys
#    Windows PowerShell:  Copy-Item .env.example .env
#    macOS/Linux:         cp .env.example .env
#    (See .env.example for the exact variables. Remember to URL-encode the DB password.)

# 3. Push the schema to Supabase and seed demo users + sample documents
npm run db:push
npm run db:seed

# 4. Start the dev server
npm run dev
```

Then open <http://localhost:3000>.

> `npm install` runs `prisma generate` automatically via the `postinstall` script.
>
> **Database config:** `DATABASE_URL` uses the Supabase **transaction pooler** (port 6543,
> `?pgbouncer=true`) and `DIRECT_URL` uses the **session pooler** (port 5432) for migrations.
> See `DEPLOYMENT.md` for details.

### Accounts

You can **create your own account** on the login screen (Create account tab), or use a seeded
**demo account** for quick review (one-click, no password):

| Name | Email | Notes |
|------|-------|-------|
| Alice Owner | `alice@ajaia.test` | Owns "Welcome to Ajaia Docs" (shared with Bob & Carol) |
| Bob Editor | `bob@ajaia.test` | Has **Editor** access to Alice's doc; owns a private doc |
| Carol Viewer | `carol@ajaia.test` | Has **Viewer** (read-only) access to Alice's doc |

**To demo sharing:** log in as **Alice**, open the welcome doc, click **Share** (share with any
email — a demo account or one you registered). Then use **Switch user** (top right) to log in as
that person and confirm the doc appears under *Shared with me*.

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm run start` | Production build / serve |
| `npm test` | Run the Vitest suite |
| `npm run db:push` | Sync the schema to the database |
| `npm run db:seed` | Seed demo users + documents |
| `npm run db:reset` | Reset + reseed the database |
| `npm run db:studio` | Open Prisma Studio (DB browser) |

---

## Testing

```bash
npm test
```

The suite (Vitest) focuses on the riskiest logic:

- **Access control** (`src/lib/access.ts`) — owner/editor/viewer/none resolution and the
  `canView` / `canEdit` / `canManage` guards, including the fail-safe for unknown permissions.
- **File import** (`src/lib/import.ts`) — extension handling, type validation, title derivation,
  and text/markdown → HTML conversion.

There's also an end-to-end HTTP smoke script at `scripts/smoke-import.mjs` (run against a live
server) that exercises the multipart import endpoint.

---

## Deployment

The app is a standard Next.js application backed by Supabase Postgres. See
[`DEPLOYMENT.md`](./DEPLOYMENT.md) for step-by-step Vercel + Supabase instructions. In short: set
the `DATABASE_URL` / `DIRECT_URL` / `SUPABASE_*` env vars, run `prisma db push` + seed once, and
deploy to Vercel.

---

## Project structure

```
prisma/
  schema.prisma        # User, Document, Share, Attachment models
  seed.ts              # Seeded users + sample documents
src/
  app/
    login/             # Account picker (mock auth)
    documents/         # Dashboard (owned vs shared)
    documents/[id]/    # Editor page
    api/               # Route handlers (auth, users, documents, shares, import)
  components/
    Editor.tsx         # TipTap editor + formatting toolbar
    ShareDialog.tsx    # Sharing UI
  lib/
    prisma.ts          # Prisma client singleton
    supabase.ts        # Supabase server client (Storage/Auth/Realtime, if needed)
    auth.ts            # Cookie session helpers
    password.ts        # bcrypt hash/verify
    validation.ts      # Email/password/name validation (unit tested)
    access.ts          # Access-control logic (unit tested)
    import.ts          # File → HTML conversion (unit tested)
  test/                # Vitest tests
```

---

## Known limitations / what's next

- **Auth scope** — real email/password registration + login (bcrypt-hashed) with a cookie session,
  but no email verification, password reset, or OAuth yet. Supabase Auth keys are also wired via
  `src/lib/supabase.ts` if you want to migrate to it.
- **No real-time co-editing** — autosave + last-write-wins, not OT/CRDT. Two people editing
  simultaneously can overwrite each other. See `ARCHITECTURE.md` for rationale.

With another 2–4 hours: presence indicators, document version history, and PDF/Markdown export.
