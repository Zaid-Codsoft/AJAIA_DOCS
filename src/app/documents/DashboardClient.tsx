"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";

interface SessionUser {
  id: string;
  name: string;
  email: string;
}

interface OwnedDoc {
  id: string;
  title: string;
  updatedAt: string;
  shareCount: number;
}

interface SharedDoc {
  id: string;
  title: string;
  updatedAt: string;
  permission: string;
  ownerName: string;
  ownerEmail: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

const CARD_TONES = [
  "from-indigo-500 to-blue-500",
  "from-violet-500 to-purple-500",
  "from-pink-500 to-rose-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-sky-500 to-cyan-500",
];
function toneFor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return CARD_TONES[h % CARD_TONES.length];
}

export default function DashboardClient({
  user,
  owned,
  shared,
}: {
  user: SessionUser;
  owned: OwnedDoc[];
  shared: SharedDoc[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const filteredOwned = useMemo(
    () => owned.filter((d) => d.title.toLowerCase().includes(query.toLowerCase())),
    [owned, query]
  );
  const filteredShared = useMemo(
    () => shared.filter((d) => d.title.toLowerCase().includes(query.toLowerCase())),
    [shared, query]
  );

  async function createDocument() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", { method: "POST" });
      if (!res.ok) throw new Error("Could not create document.");
      const { document } = await res.json();
      router.push(`/documents/${document.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setBusy(false);
    }
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/documents/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      router.push(`/documents/${data.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setBusy(false);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function deleteDocument(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setError(null);
    const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Could not delete.");
      return;
    }
    router.refresh();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const initials = user.name
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Logo size={30} withWordmark />

          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1 pr-2.5 shadow-soft transition hover:border-slate-300"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-pink-500 text-xs font-semibold text-white">
                {initials}
              </span>
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">
                {user.name.split(" ")[0]}
              </span>
              <svg className="text-slate-400" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>

            {menuOpen && (
              <>
                <button
                  className="fixed inset-0 z-10 cursor-default"
                  aria-hidden
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 z-20 mt-2 w-60 origin-top-right animate-scale-in rounded-xl border border-slate-200 bg-white p-1.5 shadow-card">
                  <div className="px-3 py-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-slate-100" />
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                    </svg>
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Title + actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Your documents
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Welcome back, {user.name.split(" ")[0]}. Create, edit, and share.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-soft transition hover:bg-slate-50 disabled:opacity-50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
              </svg>
              Import
            </button>
            <button
              onClick={createDocument}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700 disabled:opacity-50"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New document
            </button>
            <input ref={fileInputRef} type="file" accept=".txt,.md,.markdown,.docx" onChange={onUpload} className="hidden" />
          </div>
        </div>

        {/* Search */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="relative max-w-xs flex-1">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search documents…"
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm shadow-soft outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30"
            />
          </div>
          <span className="text-xs text-slate-400">Supported imports: .txt, .md, .docx (max 5&nbsp;MB)</span>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        {/* My documents */}
        <SectionHeader title="My documents" count={owned.length} />
        {filteredOwned.length === 0 ? (
          <EmptyState
            message={query ? "No documents match your search." : "No documents yet. Create one or import a file to get started."}
            showCta={!query}
            onCreate={createDocument}
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredOwned.map((doc) => (
              <li key={doc.id}>
                <DocCard
                  href={`/documents/${doc.id}`}
                  tone={toneFor(doc.id)}
                  title={doc.title}
                  meta={`Edited ${formatDate(doc.updatedAt)}`}
                  badge={doc.shareCount > 0 ? `Shared · ${doc.shareCount}` : undefined}
                  badgeTone="brand"
                  onDelete={() => deleteDocument(doc.id, doc.title)}
                />
              </li>
            ))}
          </ul>
        )}

        {/* Shared with me */}
        <SectionHeader title="Shared with me" count={shared.length} />
        {filteredShared.length === 0 ? (
          <EmptyState message={query ? "No shared documents match your search." : "Nothing shared with you yet."} />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredShared.map((doc) => (
              <li key={doc.id}>
                <DocCard
                  href={`/documents/${doc.id}`}
                  tone={toneFor(doc.id)}
                  title={doc.title}
                  meta={`${doc.ownerName} · ${formatDate(doc.updatedAt)}`}
                  badge={doc.permission === "EDIT" ? "Can edit" : "View only"}
                  badgeTone={doc.permission === "EDIT" ? "green" : "gray"}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="mb-4 mt-10 flex items-center gap-2.5">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{count}</span>
    </div>
  );
}

function DocCard({
  href,
  tone,
  title,
  meta,
  badge,
  badgeTone = "brand",
  onDelete,
}: {
  href: string;
  tone: string;
  title: string;
  meta: string;
  badge?: string;
  badgeTone?: "brand" | "green" | "gray";
  onDelete?: () => void;
}) {
  const router = useRouter();
  const toneClass = {
    brand: "bg-brand-50 text-brand-700",
    green: "bg-emerald-50 text-emerald-700",
    gray: "bg-slate-100 text-slate-600",
  }[badgeTone];

  return (
    <div
      onClick={() => router.push(href)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => (e.key === "Enter" ? router.push(href) : undefined)}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-card focus:outline-none focus:ring-2 focus:ring-brand-500/40"
    >
      {/* Preview strip */}
      <div className={`relative h-24 bg-gradient-to-br ${tone}`}>
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,#fff_1px,transparent_0)] [background-size:14px_14px]" />
        <svg className="absolute bottom-3 left-4 text-white/90" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <path d="M14 2v6h6M9 13h6M9 17h6" />
        </svg>
        {onDelete && (
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            aria-label="Delete document"
            className="absolute right-2 top-2 rounded-lg bg-white/15 p-1.5 text-white opacity-0 backdrop-blur-sm transition hover:bg-white/30 group-hover:opacity-100"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2m2 0v14a1 1 0 01-1 1H6a1 1 0 01-1-1V6" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{meta}</p>
        {badge && (
          <span className={`mt-3 inline-block w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${toneClass}`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
}

function EmptyState({
  message,
  showCta,
  onCreate,
}: {
  message: string;
  showCta?: boolean;
  onCreate?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-12 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><path d="M14 2v6h6" />
        </svg>
      </span>
      <p className="max-w-sm text-sm text-slate-500">{message}</p>
      {showCta && onCreate && (
        <button
          onClick={onCreate}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New document
        </button>
      )}
    </div>
  );
}
