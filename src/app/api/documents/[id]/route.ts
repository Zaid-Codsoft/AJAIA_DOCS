import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canEdit, canManage, getAccessLevel } from "@/lib/access";

async function loadDocWithShares(id: string) {
  return prisma.document.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: { select: { userId: true, permission: true } },
    },
  });
}

// GET /api/documents/[id] -> document + the caller's access level.
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const doc = await loadDocWithShares(params.id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }

  const accessLevel = getAccessLevel(user.id, doc, doc.shares);
  if (accessLevel === "NONE") {
    return NextResponse.json(
      { error: "You do not have access to this document." },
      { status: 403 }
    );
  }

  return NextResponse.json({
    document: {
      id: doc.id,
      title: doc.title,
      content: doc.content,
      updatedAt: doc.updatedAt,
      owner: doc.owner,
    },
    accessLevel,
  });
}

// PATCH /api/documents/[id] -> update title and/or content (requires EDIT).
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const doc = await loadDocWithShares(params.id);
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  if (!canEdit(user.id, doc, doc.shares)) {
    return NextResponse.json(
      { error: "You do not have permission to edit this document." },
      { status: 403 }
    );
  }

  let body: { title?: unknown; content?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const data: { title?: string; content?: string } = {};
  if (typeof body.title === "string") {
    const trimmed = body.title.trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: "Title cannot be empty." },
        { status: 400 }
      );
    }
    data.title = trimmed.slice(0, 200);
  }
  if (typeof body.content === "string") {
    data.content = body.content;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing to update. Provide title and/or content." },
      { status: 400 }
    );
  }

  const updated = await prisma.document.update({
    where: { id: doc.id },
    data,
    select: { id: true, title: true, updatedAt: true },
  });

  return NextResponse.json({ document: updated });
}

// DELETE /api/documents/[id] -> only the owner may delete.
export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const doc = await prisma.document.findUnique({
    where: { id: params.id },
    select: { id: true, ownerId: true },
  });
  if (!doc) {
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
  if (!canManage(user.id, doc)) {
    return NextResponse.json(
      { error: "Only the owner can delete this document." },
      { status: 403 }
    );
  }

  await prisma.document.delete({ where: { id: doc.id } });
  return NextResponse.json({ ok: true });
}
