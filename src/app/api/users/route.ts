import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// List *demo* users only (seeded accounts without a password) for the login
// quick-picker. Registered accounts are intentionally excluded so real users
// aren't exposed publicly.
export async function GET() {
  const users = await prisma.user.findMany({
    where: { passwordHash: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true },
  });
  return NextResponse.json({ users });
}
