"use client";

import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { ManualAdForm } from "@/components/ManualAdForm";
import type { CreativeAnalysis } from "@/lib/ai/extract";

interface UploadResult {
  image_url: string;
  creative: CreativeAnalysis | null;
  warning: string | null;
}

const MAX = 4 * 1024 * 1024;

export function ImageAdForm({ competitorId }: { competitorId: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [done, setDone] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setDone(false);
    if (file.size > MAX) return setError("حجم الصورة أكبر من 4 ميغابايت. خذ لقطة شاشة أصغر.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setError("استخدم صورة JPG أو PNG أو WEBP.");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/competitors/${competitorId}/ads/image`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error ?? `خطأ ${res.status}`);
      setResult(data as UploadResult);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  if (result) {
    const c = result.creative;
    return (
      <div className="space-y-3 rounded-xl border border-gold-700/60 bg-ink-900 p-4">
        <div className="text-sm font-semibold text-gold-400">راجع ما قرأه الذكاء الاصطناعي من الصورة ثم احفظ</div>
        <div className="grid gap-4 md:grid-cols-[180px_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={result.image_url} alt="صورة الإعلان" className="max-h-64 w-full rounded-lg object-contain" />
          <div className="space-y-1 text-xs leading-6 text-ink-300">
            {result.warning ? <p className="text-gold-300">{result.warning}</p> : null}
            {c?.offer ? <div><span className="text-ink-400">العرض: </span>{c.offer}</div> : null}
            {c?.cta ? <div><span className="text-ink-400">الدعوة لإجراء: </span>{c.cta}</div> : null}
            {c?.visual.description ? <div><span className="text-ink-400">الوصف البصري: </span>{c.visual.description}</div> : null}
            {c?.visual.style ? <div><span className="text-ink-400">الأسلوب: </span>{c.visual.style}</div> : null}
            {c?.visual.dominant_colors.length ? <div><span className="text-ink-400">الألوان: </span>{c.visual.dominant_colors.join("، ")}</div> : null}
            {c?.quality_notes.length ? <div><span className="text-ink-400">ملاحظات: </span>{c.quality_notes.join(" • ")}</div> : null}
          </div>
        </div>
        <ManualAdForm
          competitorId={competitorId}
          embedded
          prefill={{ body: c?.ad_text ?? "", link_title: c?.headline ?? null, image_url: result.image_url, creative: c }}
          onDone={() => { setResult(null); setDone(true); }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <button className="btn-ghost" disabled={busy} onClick={() => inputRef.current?.click()}>
        <ImagePlus className={busy ? "h-4 w-4 animate-pulse text-gold-400" : "h-4 w-4 text-gold-400"} />
        {busy ? "جارٍ رفع الصورة وقراءتها…" : "إضافة إعلان من صورة"}
      </button>
      {done ? <p className="text-sm text-emerald-300">تم حفظ الإعلان مع صورته وتحليلها البصري.</p> : null}
      {error ? <p className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
