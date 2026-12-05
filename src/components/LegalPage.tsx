import Link from "next/link";
import { Logo } from "@/components/ui";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-800">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/"><Logo /></Link>
          <Link href="/signup" className="btn-gold px-3 py-1.5">جرّب مجاناً</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-ink-500">آخر تحديث: {updated}</p>
        <div className="mt-8 space-y-6 leading-8 text-ink-200 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-gold-400 [&_li]:mr-5 [&_li]:list-disc">
          {children}
        </div>
      </main>
    </div>
  );
}
