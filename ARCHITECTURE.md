# Architecture Note — Ajaia Docs

A short explanation of what I prioritized, the key decisions, and the tradeoffs I made within
the 4–6 hour timebox.

## What I optimized for

The brief rewards **depth in a few areas over shallow coverage everywhere**, and **product
judgment** as much as implementation. So I aimed for a small number of features that work
end-to-end and feel coherent, plus the engineering-quality signals that were explicitly asked
for (tests, validation, deployment path, docs).

Priority order I worked in:

1. A **coherent core loop**: create → edit (rich text) → autosave → reopen.
2. **Sharing with real, server-enforced access control** (the most interesting logic).
3. **File import** as the product-relevant upload feature.
4. **Engineering quality**: tests on the risky logic, validation/error handling, docs, deploy config.

## Stack and why

- **Next.js 14 (App Router) + TypeScript** — one deployable unit for UI + API. Server Components
  fetch data directly (dashboard, editor page load), while interactive pieces (editor, dialogs)
  are Client Components. Fewer moving parts than a separate SPA + API server.
- **TipTap (ProseMirror)** — a mature rich-text engine that gives bold/italic/underline/headings/
  lists/quotes/undo out of the box, so I could spend time on product behavior instead of
  reinventing a contenteditable editor.
- **Prisma + Supabase Postgres** — a typed data layer over a managed Postgres. Prisma connects
  through Supabase's connection pooler (transaction mode at runtime, session mode for migrations),
  which suits serverless hosts like Vercel. The schema started on SQLite for zero-config local
  iteration and moved to Supabase with only a datasource change.
- **Tailwind CSS** — fast path to a clean, consistent UI.

## Data model

```
User (id, name, email)
Document (id, title, content, ownerId, timestamps)
Share (id, documentId, userId, permission)   // unique (documentId, userId)
Attachment (id, documentId, filename, mimeType, size)   // modeled, reserved for future use
```

- **Content is stored as HTML**. TipTap serializes to/from HTML natively, and HTML makes file
  import trivial (docx→HTML via mammoth, markdown→HTML via marked, txt→paragraphs). ProseMirror
  JSON would be marginally more "correct" but adds conversion friction for the import feature.
- **Permission is a validated string (`"VIEW" | "EDIT"`)** validated at the application boundary
  (`isValidPermission`). Kept as a string rather than a DB enum so the same schema worked on both
  SQLite (local) and Postgres (Supabase) without an enum migration.

## Access control (the part I was most careful about)

All authorization lives in one pure, framework-free module — `src/lib/access.ts` — so it's easy
to reason about and unit test:

- `getAccessLevel(userId, doc, shares) → OWNER | EDIT | VIEW | NONE` (ownership always wins).
- `canView` / `canEdit` / `canManage` derive from it.
- Unknown/garbage permission strings fail **safe** (treated as VIEW, never EDIT).

Every API route re-checks permissions on the server — the UI hides controls (e.g. Share button,
read-only editor) as a convenience, but the server is the source of truth. This is verified both
by unit tests and by an HTTP smoke test that confirms a Viewer receives `403` when attempting to
edit or share.

## Autosave

The editor debounces changes (800 ms) and `PATCH`es title/content. A ref-based pending buffer
means the latest edit always wins and failed saves are re-queued for the next flush; a
`beforeunload` guard warns on unsaved changes. This is deliberately **last-write-wins**, not
conflict-free.

## Deliberate scope cuts (and why)

- **No real-time OT/CRDT collaboration.** This is the single largest effort sink in a
  "Google-Docs-like" build and wasn't required. Autosave + shared access demonstrates the
  collaboration *model*; true concurrent editing would need a sync engine (Yjs) and a websocket
  layer that I couldn't do justice to in the timebox. Presence indicators are the natural next step.
- **Auth kept lightweight.** Real email/password registration + login (bcrypt-hashed, cookie
  session) is implemented so anyone can create an account and use the app fully, and seeded demo
  accounts offer one-click review. I deliberately stopped short of email verification, password
  reset, and OAuth — well-understood but low-signal for this exercise.
- **No granular org RBAC.** Two roles (Viewer/Editor) + owner cover the requirement cleanly.

## Error handling & validation

- API routes validate input (JSON parse guards, required fields, permission enum, title non-empty,
  upload type + size limits) and return meaningful status codes (`400/401/403/404/422`).
- The UI surfaces server error messages (share failures, unsupported uploads, delete conflicts).

## If I had another 2–4 hours

1. Presence indicators ("Bob is viewing") via a lightweight polling or websocket channel.
2. Document version history (append-only snapshots on save).
3. Export to Markdown/PDF.
4. Replace `db push` with real Prisma migrations for production hygiene.
