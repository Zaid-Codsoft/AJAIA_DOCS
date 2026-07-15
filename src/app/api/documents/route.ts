import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/documents -> { owned: [...], shared: [...] } for the current user.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const [owned, sharedRows] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        updatedAt: true,
        owner: { select: { id: true, name: true, email: true } },
        _count: { select: { shares: true } },
      },
    }),
    prisma.share.findMany({
      where: { userId: user.id },
      orderBy: { document: { updatedAt: "desc" } },
      select: {
        permission: true,
        document: {
          select: {
            id: true,
            title: true,
            updatedAt: true,
            owner: { select: { id: true, name: true, email: true } },
          },
        },
      },
    }),
  ]);

  const shared = sharedRows.map((s) => ({
    ...s.document,
    permission: s.permission,
  }));

  return NextResponse.json({ owned, shared });
}

// POST /api/documents -> create a new empty document owned by the current user.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let title = "Untitled document";
  try {
    const body = await req.json();
    if (body && typeof body.title === "string" && body.title.trim()) {
      title = body.title.trim().slice(0, 200);
    }
  } catch {
    // No/invalid body is fine — use the default title.
  }

  const doc = await prisma.document.create({
    data: { title, ownerId: user.id, content: "<p></p>" },
    select: { id: true, title: true },
  });

  return NextResponse.json({ document: doc }, { status: 201 });
}
