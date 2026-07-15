import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const SESSION_COOKIE = "ajaia_uid";

/**
 * Attach the session cookie to a response. Marks it `secure` only when the
 * request actually arrived over HTTPS, so login works both on HTTPS deployments
 * and over plain HTTP (e.g. `npm run start` locally).
 */
export function setSessionCookie(
  res: NextResponse,
  userId: string,
  req: NextRequest
): void {
  const isHttps =
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto") === "https";

  res.cookies.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
    secure: isHttps,
  });
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

/**
 * Lightweight mock auth: the session cookie holds a seeded user's id.
 * Returns the current user (or null if not "logged in").
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const uid = store.get(SESSION_COOKIE)?.value;
  if (!uid) return null;

  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { id: true, name: true, email: true },
  });
  return user;
}
