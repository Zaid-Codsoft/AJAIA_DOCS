"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import RichTextEditor from "@/components/Editor";
import ShareDialog from "@/components/ShareDialog";

type SaveState = "saved" | "saving" | "unsaved" | "error";

interface DocData {
  id: string;
  title: string;
  content: string;
  owner: { id: string; name: string; email: string };
}

const AUTOSAVE_DELAY = 800;

export default function EditorClient({
  document: doc,
  accessLevel,
}: {
  document: DocData;
  accessLevel: "OWNER" | "EDIT" | "VIEW";
}) {
  const canEdit = accessLevel === "OWNER" || accessLevel === "EDIT";
  const isOwner = accessLevel === "OWNER";

  const [title, setTitle] = useState(doc.title);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [showShare, setShowShare] = useState(false);

  const pending = useRef<{ title?: string; content?: string }>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    const payload = pending.current;
    pending.current = {};
    if (Object.keys(payload).length === 0) return;

    setSaveState("saving");
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("save failed");
      setSaveState((s) => (s === "saving" ? "saved" : s));
    } catch {
      setSaveState("error");
      pending.current = { ...payload, ...pending.current };
    }
  }, [doc.id]);

  const scheduleSave = useCallback(
    (patch: { title?: string; content?: string }) => {
      pending.current = { ...pending.current, ...patch };
      setSaveState("unsaved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, AUTOSAVE_DELAY);
    },
    [flush]
  );

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (saveState === "unsaved" || saveState === "saving") {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  function onTitleChange(value: string) {
    setTitle(value);
    if (canEdit) scheduleSave({ title: value });
  }

  function onContentChange(html: string) {
    if (canEdit) scheduleSave({ content: html });
  }

  const initials = doc.owner.name
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-2.5">
          <Link
            href="/documents"
            className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Back to documents"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </Link>

          <input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            readOnly={!canEdit}
            aria-label="Document title"
            className="min-w-0 flex-1 truncate rounded-lg border border-transparent px-2.5 py-1.5 text-base font-semibold text-slate-900 outline-none transition hover:border-slate-200 focus:border-brand-400 focus:ring-2 focus:ring-brand-500/20 read-only:hover:border-transparent"
            placeholder="Untitled document"
          />

          <SaveIndicator state={saveState} canEdit={canEdit} />

          {isOwner && (
            <button
              onClick={() => setShowShare(true)}
              className="ml-1 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
              </svg>
              <span className="hidden sm:inline">Share</span>
            </button>
          )}
        </div>

        {!canEdit && (
          <div className="flex items-center justify-center gap-1.5 bg-amber-50 px-4 py-1.5 text-center text-xs font-medium text-amber-700">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" />
            </svg>
            View only — you don&apos;t have edit access to this document.
          </div>
        )}
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 animate-fade-in">
        <div className="rounded-2xl border border-slate-200 bg-white px-8 py-10 shadow-card sm:px-12">
          <RichTextEditor
            initialContent={doc.content}
            editable={canEdit}
            onChange={onContentChange}
          />
        </div>
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-pink-500 text-[9px] font-semibold text-white">
            {initials}
          </span>
          Owned by {doc.owner.name}
        </div>
      </main>

      {showShare && (
        <ShareDialog
          documentId={doc.id}
          documentTitle={title}
          ownerEmail={doc.owner.email}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
}

function SaveIndicator({ state, canEdit }: { state: SaveState; canEdit: boolean }) {
  if (!canEdit) return null;
  const map: Record<SaveState, { label: string; className: string; dot: string }> = {
    saved: { label: "Saved", className: "text-slate-400", dot: "bg-emerald-400" },
    saving: { label: "Saving…", className: "text-brand-500", dot: "bg-brand-400 animate-pulse" },
    unsaved: { label: "Unsaved", className: "text-slate-400", dot: "bg-slate-300" },
    error: { label: "Save failed — retrying", className: "text-red-500", dot: "bg-red-400" },
  };
  const { label, className, dot } = map[state];
  return (
    <span className={`hidden items-center gap-1.5 whitespace-nowrap px-2 text-xs sm:flex ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
