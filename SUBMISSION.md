# Submission — Ajaia Docs

A lightweight collaborative document editor built for the Ajaia product-engineering take-home.

## What's included

| Item | Location |
|------|----------|
| Source code | this repository |
| Setup & run instructions | [`README.md`](./README.md) |
| Architecture note | [`ARCHITECTURE.md`](./ARCHITECTURE.md) |
| AI workflow note | [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) |
| Deployment guide | [`DEPLOYMENT.md`](./DEPLOYMENT.md) |
| Automated tests | `src/test/` (run with `npm test`) |
| Progress / decision log | [`memory.md`](./memory.md) |
| Original brief | [`detail.md`](./detail.md) |

## Live URL

_Add your deployed URL here once hosted (see `DEPLOYMENT.md`)._

`LIVE_URL: <paste here>`

## Walkthrough video

_Add your unlisted Loom/YouTube link here._

`VIDEO_URL: <paste here>`

## Test / review accounts

You can **register your own account** on the login screen, or use a one-click demo account
(no password) for quick review:

| Name | Email | Role in demo |
|------|-------|--------------|
| Alice Owner | `alice@ajaia.test` | Owns the welcome document; can share it |
| Bob Editor | `bob@ajaia.test` | Editor access to Alice's doc; owns a private doc |
| Carol Viewer | `carol@ajaia.test` | View-only access to Alice's doc |

Use **Switch user** (top-right) to change accounts.

## How to run locally (quick version)

```bash
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
                            # then fill in the Supabase connection strings + keys
npm run db:push             # create tables in Supabase
npm run db:seed             # seed demo data
npm run dev                 # http://localhost:3000
npm test                    # run the test suite
```

## Feature status

**Working end to end**

- Account registration + email/password login (bcrypt-hashed), plus one-click demo accounts
- Create / rename / edit documents with rich text (bold, italic, underline, strikethrough,
  H1–H3, bullet & numbered lists, quote, undo/redo)
- Autosave with a live save-status indicator; content persists across refresh
- Import `.txt` / `.md` / `.docx` files into new editable documents (5 MB cap, type-validated)
- Sharing with **Viewer** / **Editor** permissions; owned-vs-shared dashboard distinction
- Server-enforced access control (viewers can't edit; non-owners can't share or delete)
- Persistence via **Supabase Postgres** (Prisma); seeded demo data
- Automated tests (22) + production build/typecheck passing

**Intentionally deprioritized** (see `ARCHITECTURE.md` for rationale)

- Real-time concurrent co-editing (autosave is last-write-wins, not OT/CRDT)
- Auth extras: email verification, password reset, OAuth (core email/password auth is done)
- File attachments UI (the `Attachment` model is scaffolded but not surfaced)

**What I'd build next with 2–4 more hours**

- Presence indicators ("Bob is viewing")
- Document version history
- Export to Markdown / PDF
