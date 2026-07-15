# Deployment Guide — Ajaia Docs

Ajaia Docs is a standard Next.js 14 app backed by **Supabase Postgres** (via Prisma). The
recommended host is **Vercel**, which is free-tier friendly.

## Prerequisites

- A Supabase project (already configured for this build — project ref `ntnsijnqethvximubbtg`).
- The Postgres connection strings from **Supabase Dashboard → Project Settings → Database →
  Connection string**:
  - `DATABASE_URL` — **Transaction** pooler (port `6543`) with `?pgbouncer=true`
  - `DIRECT_URL` — **Session** pooler (port `5432`), used by Prisma for migrations / `db push`
- The password in the URL must be URL-encoded (e.g. `@` → `%40`).

## 1. Initialize the database (once)

From your machine, with `.env` filled in (see `.env.example`):

```bash
npm install
npx prisma db push      # creates the tables in Supabase
npm run db:seed         # seeds demo users + sample documents
```

## 2. Deploy to Vercel

1. Push the repo to GitHub and import it at [vercel.com](https://vercel.com).
2. Add the environment variables in **Project Settings → Environment Variables**:
   ```
   DATABASE_URL             = postgresql://postgres.<ref>:<pwd>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
   DIRECT_URL               = postgresql://postgres.<ref>:<pwd>@aws-0-<region>.pooler.supabase.com:5432/postgres
   SUPABASE_URL             = https://<ref>.supabase.co
   SUPABASE_PUBLISHABLE_KEY = sb_publishable_...
   SUPABASE_SECRET_KEY      = sb_secret_...
   SUPABASE_JWKS_URL        = https://<ref>.supabase.co/auth/v1/.well-known/jwks.json
   ```
3. Deploy. Vercel runs `npm install` (which runs `prisma generate` via the `postinstall` script)
   and `npm run build` automatically.

> **Why the pooler?** Vercel's serverless functions open many short-lived connections. The
> transaction-mode pooler (port 6543, `pgbouncer=true`) is designed for this; the direct
> connection would exhaust Postgres connections. Prisma uses `DIRECT_URL` only for schema
> operations.

## Production notes

- **Seeding**: the seed creates demo accounts (`alice/bob/carol@ajaia.test`) so reviewers can test
  the sharing flow immediately. Remove or replace the seed for a real deployment.
- **Migrations**: this project uses `prisma db push` for speed within the timebox. For a long-lived
  production database, switch to `prisma migrate deploy` with committed migration files.
- **Auth**: authentication is intentionally mocked (seeded users, no passwords). Replace with real
  auth (e.g. Supabase Auth — keys are already wired via `src/lib/supabase.ts`) before non-demo use.
- **Cookie security**: the session cookie is marked `secure` automatically when served over HTTPS.
