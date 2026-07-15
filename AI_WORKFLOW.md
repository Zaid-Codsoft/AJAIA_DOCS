# AI Workflow Note — Ajaia Docs

How I used AI on this assignment, where it helped, what I rejected, and how I verified the result.
The goal was practical leverage without outsourcing judgment.

## Tools used

- **Cursor** (agent + inline edits) as the primary coding environment, backed by a frontier
  coding model.
- The model was used for scaffolding, boilerplate, wiring, docs, and rubber-ducking design
  tradeoffs — not for making the product decisions, which I owned.

## Where AI materially sped things up

- **Boilerplate and glue**: API route handlers, the Prisma schema, the seed script, Tailwind-
  styled components (dashboard cards, share dialog, toolbar). This is the highest-leverage,
  lowest-risk use — lots of repetitive, well-specified code.
- **Editor integration**: getting TipTap wired into the Next.js App Router correctly, including
  the toolbar active-state hookup.
- **Documentation**: first drafts of the README/architecture notes, which I then edited for
  accuracy and tone.
- **Test enumeration**: brainstorming edge cases for the access-control tests (unknown permission
  strings, null user, ownership-beats-share).

## What AI output I changed or rejected

- **Cookie `secure` flag**: the generated login route hard-coded `secure: process.env.NODE_ENV
  === "production"`. That silently breaks login when a production build is served over plain HTTP
  (local `npm run start`, some preview hosts) because the browser won't return the cookie. I
  **caught this during end-to-end testing** (a `401` right after a successful login) and changed
  it to derive `secure` from the actual request protocol (`https` / `x-forwarded-proto`).
- **TipTap Underline**: initial code registered `@tiptap/extension-underline` separately. In
  TipTap v3, `StarterKit` already bundles Underline, so registering it again throws a duplicate-
  extension error. I removed the redundant registration after checking the StarterKit types.
- **Prisma version**: tooling installed Prisma 7 (brand new, breaking generator changes). I
  **rejected** it in favor of the stable Prisma 6 line to avoid burning timebox on churn.
- **Prisma enums on SQLite**: the first schema draft used a native `enum Permission`. SQLite
  doesn't support Prisma enums, so I switched to a validated string and added app-level validation.
- I trimmed AI-suggested comments that merely narrated the code, keeping only intent/tradeoff notes.

## How I verified correctness, UX, and reliability

- **Automated tests** (`npm test`, Vitest): 22 tests covering access-control resolution/guards and
  file-import conversion — the two areas where a subtle bug would be most damaging.
- **End-to-end HTTP checks** against a running server: login → list → create → edit → fetch →
  share, then **switched to a Viewer account and confirmed `403`** on edit and share attempts.
  A separate Node smoke script exercised the multipart import endpoint (markdown → HTML, and
  rejection of an unsupported `.exe`).
- **Production build** (`npm run build`): full TypeScript typecheck + lint pass on every route
  and component before considering anything "done".
- **Manual UX pass**: verified the editing flow, autosave indicator, read-only mode for viewers,
  and the owned-vs-shared distinction behave coherently.

## Principle

AI wrote a lot of the *lines*; I owned the *decisions* — scope cuts, the data model, the
access-control design, and every fix above came from reviewing AI output against how the product
should actually behave, then verifying with tests and real requests.
