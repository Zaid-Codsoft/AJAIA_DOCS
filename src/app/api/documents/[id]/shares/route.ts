import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canManage, isValidPermission } from "@/lib/access";

async function ownerGuard(docId: string) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Not authenticated." }, { status: 401 }) };
  }
  const doc = await prisma.document.findUnique({
    where: { id: docId },
    select: { id: true, ownerId: true },
  });
  if (!doc) {
    return { error: NextResponse.json({ error: "Document not found." }, { status: 404 }) };
  }
  if (!canManage(user.id, doc)) {
    return {
      error: NextResponse.json(
        { error: "Only the owner can manage sharing." },
        { status: 403 }
      ),
    };
  }
  return { user, doc };
}

// GET -> list current shares for a document (owner only).
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const guard = await ownerGuard(params.id);
  if (guard.error) return guard.error;

  const shares = await prisma.share.findMany({
    where: { documentId: params.id },
    select: {
      permission: true,
      user: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ shares });
}

// POST -> grant/update access for a user by email (owner only).
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const guard = await ownerGuard(params.id);
  if (guard.error) return guard.error;
  const { doc, user: owner } = guard;

  let body: { email?: string; permission?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const permission = body.permission ?? "VIEW";

  if (!email) {
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }
  if (!isValidPermission(permission)) {
    return NextResponse.json(
      { error: "Permission must be VIEW or EDIT." },
      { status: 400 }
    );
  }

  const target = await prisma.user.findUnique({ where: { email } });
  if (!target) {
    return NextResponse.json(
      { error: `No user found with email "${email}".` },
      { status: 404 }
    );
  }
  if (target.id === owner.id) {
    return NextResponse.json(
      { error: "You already own this document." },
      { status: 400 }
    );
  }

  const share = await prisma.share.upsert({
    where: { documentId_userId: { documentId: doc.id, userId: target.id } },
    update: { permission },
    create: { documentId: doc.id, userId: target.id, permission },
    select: {
      permission: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ share }, { status: 201 });
}

// DELETE ?userId=... -> revoke a user's access (owner only).
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  const guard = await ownerGuard(params.id);
  if (guard.error) return guard.error;

  const userId = new URL(req.url).searchParams.get("userId");
  if (!userId) {
    return NextResponse.json(
      { error: "userId query parameter is required." },
      { status: 400 }
    );
  }

  await prisma.share.deleteMany({
    where: { documentId: params.id, userId },
  });
  return NextResponse.json({ ok: true });
}
