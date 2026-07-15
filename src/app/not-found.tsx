import Link from "next/link";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 p-6 text-center">
      <Logo size={44} />
      <div>
        <p className="text-5xl font-bold tracking-tight text-slate-900">404</p>
        <p className="mt-2 max-w-sm text-slate-500">
          We couldn&apos;t find that page. It may have been moved or deleted.
        </p>
      </div>
      <Link
        href="/documents"
        className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lift transition hover:bg-brand-700"
      >
        Back to documents
      </Link>
    </main>
  );
}
