import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-side Supabase client using the secret key (full access — never expose to the browser).
// Primary database access in this app goes through Prisma; this client is available for
// Supabase-specific features (Storage, Auth admin, Realtime) if needed.
//
// Lazily created so the app still boots if Supabase env vars are absent (e.g. pure local SQLite
// setups or during unit tests).

let cached: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env."
    );
  }

  cached = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}
