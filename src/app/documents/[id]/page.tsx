import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAccessLevel } from "@/lib/access";
import EditorClient from "./EditorClient";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: { id: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const doc = await prisma.document.findUnique({
    where: { id: params.id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      shares: { select: { userId: true, permission: true } },
    },
  });

  if (!doc) notFound();

  const accessLevel = getAccessLevel(user.id, doc, doc.shares);
  if (accessLevel === "NONE") {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0110 0v4" />
          </svg>
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">No access</h1>
        <p className="max-w-sm text-slate-500">
          You don&apos;t have permission to view this document. Ask the owner to
          share it with you.
        </p>
        <Link
          href="/documents"
          className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700"
        >
          Back to my documents
        </Link>
      </main>
    );
  }

  return (
    <EditorClient
      document={{
        id: doc.id,
        title: doc.title,
        content: doc.content,
        owner: doc.owner,
      }}
      accessLevel={accessLevel}
    />
  );
}
