"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardPaste, Check } from "lucide-react";
import { apiCall } from "@/components/client-api";
import { Badge } from "@/components/ui";
import { PLATFORM_LABELS, fmtDate } from "@/lib/format";

interface Candidate {
  ad_archive_id: string | null;
  body: string;
  link_title: string | null;
  start_date: string | null;
  is_active: boolean;
  platforms: string[];
  duplicate: boolean;
  status_changed?: boolean;
}

interface ParseResponse {
  method: "ai" | "heuristic";
  note: string | null;
  candidates: Candidate[];
  dropped: { reason: string; preview: string }[];
}

export function BulkPasteForm({ competitorId, libraryUrl, tiktokUrl }: { competitorId: string; libraryUrl?: string; tiktokUrl?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<"meta" | "tiktok">("meta");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"parse" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ParseResponse | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [done, setDone] = useState<string | null>(null);

  async function parse() {
    setBusy("parse");
    setError(null);
    setDone(null);
    try {
      const r = await apiCall<ParseResponse>(`/api/competitors/${competitorId}/ads/parse`, "POST", { text, source });
      setResult(r);
      setSelected(new Set(r.candidates.map((c, i) => (c.duplicate && !c.status_changed ? -1 : i)).filter((i) => i >= 0)));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!result) return;
    setBusy("save");
    setError(null);
    try {
      const ads = result.candidates
        .filter((_, i) => selected.has(i))
        .map((c) => ({
          ad_archive_id: c.ad_archive_id,
          body: c.body,
          link_title: c.link_title,
          start_date: c.start_date,
          is_active: c.is_active,
          platforms: c.platforms,
        }));
      const r = await apiCall<{ inserted: number; skipped: number; statusUpdated?: number }>(`/api/competitors/${competitorId}/ads/bulk`, "POST", { ads });
      const parts = [`تم حفظ ${r.inserted} إعلان جديد`];
      if (r.statusUpdated) parts.push(`تحديث حالة ${r.statusUpdated} إعلان`);
      setDone(parts.join("، ") + ".");
      setResult(null);
      setText("");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  function toggle(i: number) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  }

  if (!open) {
    return (
      <div className="space-y-2">
        <button className="btn-gold" onClick={() => setOpen(true)}>
          <ClipboardPaste className="h-4 w-4" /> لصق جماعي من مكتبة الإعلانات
        </button>
        {done ? <p className="text-sm text-emerald-300">{done}</p> : null}
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-gold-700/60 bg-ink-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-gold-400">لصق جماعي من مكتبة الإعلانات</div>
        <div className="inline-flex rounded-lg border border-ink-700 p-0.5 text-xs" role="tablist" aria-label="مصدر الإعلانات">
          {(["meta", "tiktok"] as const).map((s) => (
            <button key={s} type="button" role="tab" aria-selected={source === s} onClick={() => setSource(s)}
              className={`rounded-md px-3 py-1 ${source === s ? "bg-gold-500 font-bold text-black" : "text-ink-300"}`}>
              {s === "meta" ? "فيسبوك وإنستغرام" : "تيك توك"}
            </button>
          ))}
        </div>
      </div>
      <ol className="list-inside list-decimal space-y-1 text-xs leading-6 text-ink-300">
        <li>
          {source === "meta" ? "افتح صفحة المنافس في مكتبة إعلانات Meta" : "افتح مكتبة إعلانات تيك توك وابحث باسم المنافس"}
          {(source === "meta" ? libraryUrl : tiktokUrl) ? (
            <> (<a href={source === "meta" ? libraryUrl : tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-gold-400 underline">افتحها من هنا</a>)</>
          ) : null}
          ، وانزل للأسفل حتى تظهر كل الإعلانات.
        </li>
        <li>حدّد كل نص الصفحة: على الكمبيوتر Ctrl+A ثم Ctrl+C، وعلى الهاتف اضغط مطوّلاً ← تحديد الكل ← نسخ.</li>
        <li>الصق هنا واضغط «استخراج الإعلانات». ستراجعها قبل الحفظ.</li>
      </ol>
      {source === "tiktok" ? (
        <p className="rounded-lg bg-ink-850 p-2 text-[11px] leading-5 text-ink-400">
          ملاحظة: مكتبة تيك توك العامة تعرض بالأساس الإعلانات اللي ظهرت بأوروبا وبريطانيا وسويسرا، فإعلانات بعض المنافسين المحليين ممكن ما تطلع بيها. إذا ما لكيتها، صوّر الإعلان من التطبيق وارفعه بـ«تحليل صورة إعلان».
        </p>
      ) : null}
      {!result ? (
        <>
          <textarea
            className="input min-h-48 text-xs"
            placeholder="الصق نص صفحة مكتبة الإعلانات هنا…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="flex gap-2">
            <button className="btn-gold" disabled={busy !== null || text.trim().length < 20} onClick={parse}>
              {busy === "parse" ? "جارٍ الاستخراج…" : "استخراج الإعلانات"}
            </button>
            <button className="btn-ghost" onClick={() => setOpen(false)}>إلغاء</button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge tone="gold">{result.candidates.length} إعلان مستخرج</Badge>
            <Badge>{result.method === "ai" ? "استخراج ذكي + تحقق من المصدر" : "استخراج تلقائي بسيط"}</Badge>
            {result.dropped.length ? <Badge tone="red">استُبعد {result.dropped.length} لعدم مطابقة المصدر</Badge> : null}
          </div>
          {result.note ? <p className="text-xs text-gold-300">{result.note}</p> : null}
          <div className="max-h-[28rem] space-y-2 overflow-y-auto">
            {result.candidates.map((c, i) => (
              <label
                key={i}
                className={`flex cursor-pointer gap-3 rounded-lg border p-3 text-sm ${selected.has(i) ? "border-gold-600 bg-gold-500/5" : "border-ink-700"}`}
              >
                <input type="checkbox" className="mt-1 accent-gold-500" checked={selected.has(i)} onChange={() => toggle(i)} />
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap gap-1.5 text-xs">
                    {c.is_active ? <Badge tone="green">نشط</Badge> : <Badge>متوقف</Badge>}
                    {c.status_changed ? <Badge tone="gold">تغيّرت حالته — سيُحدَّث</Badge> : c.duplicate ? <Badge tone="red">محفوظ مسبقاً</Badge> : null}
                    {c.ad_archive_id ? <span className="font-mono text-ink-400">#{c.ad_archive_id}</span> : <span className="text-ink-500">بلا معرّف</span>}
                    <span className="text-ink-400">البدء: {c.start_date ? fmtDate(c.start_date) : "—"}</span>
                    {c.platforms.map((p) => <Badge key={p}>{PLATFORM_LABELS[p] ?? p}</Badge>)}
                  </div>
                  {c.link_title ? <div className="font-semibold">{c.link_title}</div> : null}
                  <p className="line-clamp-4 whitespace-pre-line leading-7 text-ink-200">{c.body}</p>
                </div>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-gold" disabled={busy !== null || selected.size === 0} onClick={save}>
              <Check className="h-4 w-4" /> {busy === "save" ? "جارٍ الحفظ…" : `حفظ المحدد (${selected.size})`}
            </button>
            <button className="btn-ghost" onClick={() => setResult(null)}>رجوع للنص</button>
            <button className="btn-ghost" onClick={() => { setResult(null); setOpen(false); }}>إلغاء</button>
          </div>
        </>
      )}
      {error ? <p className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
