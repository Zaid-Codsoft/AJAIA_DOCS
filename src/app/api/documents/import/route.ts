import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  MAX_UPLOAD_BYTES,
  SUPPORTED_EXTENSIONS,
  convertFileToHtml,
  isSupportedFile,
} from "@/lib/import";

// POST /api/documents/import (multipart/form-data, field "file")
// -> converts the uploaded file into a new editable document.
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload." },
      { status: 400 }
    );
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "No file provided under field 'file'." },
      { status: 400 }
    );
  }

  if (!isSupportedFile(file.name)) {
    return NextResponse.json(
      {
        error: `Unsupported file type. Allowed: ${SUPPORTED_EXTENSIONS.join(", ")}`,
      },
      { status: 400 }
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `File too large. Max ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB.` },
      { status: 400 }
    );
  }

  let result;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    result = await convertFileToHtml(file.name, buffer);
  } catch (err) {
    console.error("Import conversion failed:", err);
    return NextResponse.json(
      { error: "Failed to read the file. It may be corrupted." },
      { status: 422 }
    );
  }

  const doc = await prisma.document.create({
    data: {
      title: result.title,
      content: result.html || "<p></p>",
      ownerId: user.id,
    },
    select: { id: true, title: true },
  });

  return NextResponse.json({ document: doc }, { status: 201 });
}
