import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { normalizeEmail } from "@/lib/validation";

// Login supports two modes:
//   1. Demo quick-login:  { userId }  -> only for seeded accounts (no password set)
//   2. Password login:    { email, password } -> for registered users
export async function POST(req: NextRequest) {
  let body: { userId?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { userId, email, password } = body;

  // --- Mode 1: demo quick-login by userId ---
  if (userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, passwordHash: true },
    });
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (user.passwordHash) {
      return NextResponse.json(
        { error: "This account is password-protected. Sign in with your password." },
        { status: 400 }
      );
    }
    const res = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
    });
    setSessionCookie(res, user.id, req);
    return res;
  }

  // --- Mode 2: password login by email ---
  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: normalizeEmail(email) },
    select: { id: true, name: true, email: true, passwordHash: true },
  });

  // Generic message to avoid leaking which emails exist.
  const invalid = NextResponse.json(
    { error: "Invalid email or password." },
    { status: 401 }
  );

  if (!user || !user.passwordHash) {
    return invalid;
  }
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return invalid;

  const res = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email },
  });
  setSessionCookie(res, user.id, req);
  return res;
}
