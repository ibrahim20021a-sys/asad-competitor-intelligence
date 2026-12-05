"use client";

import { useState } from "react";
import { Link2, MessageCircle, X } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";

interface Share { id: string; url: string; views: number }

export function ShareReportButton({ kind, targetId }: { kind: "client" | "competitor" | "analysis"; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState<Share | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setOpen(true);
    if (share) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/shares", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, targetId }) });
    const b = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) setError(b.error ?? "تعذّر إنشاء الرابط");
    else setShare(b);
  }

  async function revoke() {
    if (!share || !confirm("توقف الرابط؟ اللي عنده الرابط ما يكدر يفتح التقرير بعد.")) return;
    setBusy(true);
    const res = await fetch(`/api/shares/${share.id}`, { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setShare(null);
      setOpen(false);
    } else setError("تعذّر إيقاف الرابط");
  }

  return (
    <>
      <button type="button" onClick={create} className="btn-ghost">
        <Link2 className="h-4 w-4" /> مشاركة برابط
      </button>
      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div className="card w-full max-w-md" role="dialog" aria-label="مشاركة التقرير" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div className="font-bold">مشاركة التقرير برابط</div>
              <button aria-label="إغلاق" onClick={() => setOpen(false)} className="p-1 text-ink-400"><X className="h-4 w-4" /></button>
            </div>
            {busy && !share ? <p className="text-sm text-ink-400">ديسوي الرابط…</p> : null}
            {error ? <p className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
            {share ? (
              <div className="space-y-4">
                <p className="text-sm leading-7 text-ink-300">أي شخص عنده هذا الرابط يكدر يشوف التقرير (بدون حساب)، ويطلع باسم شركتك. التقرير يتحدّث تلقائياً لما تضيف بيانات.</p>
                <div className="flex items-center gap-2">
                  <code dir="ltr" className="min-w-0 flex-1 truncate rounded-lg bg-ink-900 px-3 py-2 text-xs text-gold-300">{share.url}</code>
                  <CopyButton text={share.url} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <a className="btn-gold" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent("تقرير تحليل المنافسين:\n" + share.url)}`}>
                    <MessageCircle className="h-4 w-4" /> دزه على واتساب
                  </a>
                  <a className="btn-ghost" href={share.url} target="_blank" rel="noopener noreferrer">افتح الرابط</a>
                </div>
                <div className="flex items-center justify-between border-t border-ink-800 pt-3 text-xs text-ink-400">
                  <span>انفتح {share.views} مرة</span>
                  <button type="button" onClick={revoke} disabled={busy} className="text-red-400 hover:underline">إيقاف الرابط</button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
