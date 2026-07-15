"use client";

import { useEffect, useState } from "react";

interface UserInfo {
  id: string;
  name: string;
  email: string;
}

interface ShareEntry {
  permission: string;
  user: UserInfo;
}

export default function ShareDialog({
  documentId,
  documentTitle,
  ownerEmail,
  onClose,
}: {
  documentId: string;
  documentTitle: string;
  ownerEmail: string;
  onClose: () => void;
}) {
  const [demoUsers, setDemoUsers] = useState<UserInfo[]>([]);
  const [shares, setShares] = useState<ShareEntry[]>([]);
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState<"VIEW" | "EDIT">("VIEW");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadShares() {
    const res = await fetch(`/api/documents/${documentId}/shares`);
    if (res.ok) {
      const d = await res.json();
      setShares(d.shares ?? []);
    }
  }

  useEffect(() => {
    // Demo accounts are offered as quick suggestions; any registered email works too.
    fetch("/api/users")
      .then((r) => r.json())
      .then((d) => setDemoUsers(d.users ?? []));
    loadShares();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  async function addShare(e: React.FormEvent) {
    e.preventDefault();
    if (!email) {
      setError("Choose a person to share with.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, permission }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Could not share.");
      setEmail("");
      setPermission("VIEW");
      await loadShares();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share.");
    } finally {
      setBusy(false);
    }
  }

  async function updatePermission(targetEmail: string, next: string) {
    setError(null);
    await fetch(`/api/documents/${documentId}/shares`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: targetEmail, permission: next }),
    });
    await loadShares();
  }

  async function removeShare(userId: string) {
    setError(null);
    await fetch(`/api/documents/${documentId}/shares?userId=${userId}`, {
      method: "DELETE",
    });
    await loadShares();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md animate-scale-in rounded-2xl bg-white p-6 shadow-card ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
              <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900">Share document</h2>
            <p className="truncate text-sm text-slate-500">{documentTitle}</p>
          </div>
        </div>

        <form onSubmit={addShare} className="mt-4 flex gap-2">
          <input
            type="email"
            list="share-demo-emails"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter a person's email…"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <datalist id="share-demo-emails">
            {demoUsers
              .filter((u) => u.email !== ownerEmail)
              .map((u) => (
                <option key={u.id} value={u.email}>
                  {u.name}
                </option>
              ))}
          </datalist>
          <select
            value={permission}
            onChange={(e) => setPermission(e.target.value as "VIEW" | "EDIT")}
            className="rounded-lg border border-gray-300 px-2 py-2 text-sm"
          >
            <option value="VIEW">Viewer</option>
            <option value="EDIT">Editor</option>
          </select>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            Share
          </button>
        </form>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 ring-1 ring-red-100">
            {error}
          </p>
        )}

        <div className="mt-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            People with access
          </h3>
          <ul className="space-y-2">
            <li className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">
                  {ownerEmail}
                </span>
                <span className="text-xs text-gray-400">Owner</span>
              </span>
            </li>
            {shares.map((s) => (
              <li
                key={s.user.id}
                className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-gray-50"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {s.user.name}
                  </span>
                  <span className="block truncate text-xs text-gray-400">
                    {s.user.email}
                  </span>
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <select
                    value={s.permission}
                    onChange={(e) =>
                      updatePermission(s.user.email, e.target.value)
                    }
                    className="rounded-md border border-gray-200 px-1.5 py-1 text-xs"
                  >
                    <option value="VIEW">Viewer</option>
                    <option value="EDIT">Editor</option>
                  </select>
                  <button
                    onClick={() => removeShare(s.user.id)}
                    aria-label="Remove access"
                    className="rounded p-1 text-gray-300 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 6L6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
