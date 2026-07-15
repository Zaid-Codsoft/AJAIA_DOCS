import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import {
  isValidEmail,
  nameIssue,
  normalizeEmail,
  passwordIssue,
} from "@/lib/validation";

// POST /api/auth/register { name, email, password }
// Creates a new account and signs the user in.
export async function POST(req: NextRequest) {
  let body: { name?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const nameErr = nameIssue(body.name);
  if (nameErr) return NextResponse.json({ error: nameErr }, { status: 400 });

  if (typeof body.email !== "string" || !isValidEmail(body.email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 }
    );
  }

  const pwErr = passwordIssue(body.password);
  if (pwErr) return NextResponse.json({ error: pwErr }, { status: 400 });

  const email = normalizeEmail(body.email);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const passwordHash = await hashPassword(body.password as string);
  const user = await prisma.user.create({
    data: { name: (body.name as string).trim(), email, passwordHash },
    select: { id: true, name: true, email: true },
  });

  const res = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(res, user.id, req);
  return res;
}
