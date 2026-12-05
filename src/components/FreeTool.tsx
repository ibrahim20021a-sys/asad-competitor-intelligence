"use client";

import Link from "next/link";
import { useState } from "react";
import { Lock, Sparkles } from "lucide-react";

interface Result {
  is_ads: boolean;
  summary: string;
  offers: string[];
  angles: string[];
  weaknesses: string[];
  opportunity: string;
  sample_idea: { headline: string; primary_text: string } | null;
  data_note: string;
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="mb-1.5 text-sm font-semibold text-gold-400">{title}</div>
      <ul className="space-y-1 text-sm leading-7 text-ink-200">
        {items.map((x) => <li key={x} className="mr-4 list-disc">{x}</li>)}
      </ul>
    </div>
  );
}

export function FreeTool() {
  const [text, setText] = useState("");
  const [hp, setHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [res, setRes] = useState<Result | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRes(null);
    try {
      const r = await fetch("/api/free-analysis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, website: hp }),
      });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) setError(b.error ?? "تعذّر التحليل");
      else if (!b.is_ads) setError("النص ما يبين إعلانات. افتح صفحة المنافس بمكتبة إعلانات Meta، حدّد الإعلانات وانسخها والصقها هنا.");
      else setRes(b);
    } catch {
      setError("تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية.");
    }
    setLoading(false);
  }

  const cta = () =>
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event: "free_tool_cta" }), keepalive: true }).catch(() => {});

  return (
    <div className="rounded-3xl border border-gold-700/60 bg-ink-900/70 p-5 sm:p-8">
      <form onSubmit={run} className="space-y-3">
        <label htmlFor="free-text" className="block text-sm text-ink-300">
          افتح صفحة منافسك في{" "}
          <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noopener noreferrer" className="text-gold-400 underline">مكتبة إعلانات Meta</a>
          ، انسخ نصوص إعلاناته، والصقها هنا:
        </label>
        <textarea
          id="free-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={8000}
          required
          className="input min-h-36 resize-y text-sm leading-7"
          placeholder="مثال: نشط · بدأ عرضه في 1 ديسمبر · عرض خاص: خصم 30% على كل الوجبات… "
        />
        <input value={hp} onChange={(e) => setHp(e.target.value)} name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-ink-500">ما نحفظ النص اللي تلصقه. {text.length}/8000</span>
          <button className="btn-gold px-5" disabled={loading || text.trim().length < 60}>
            <Sparkles className="h-4 w-4" /> {loading ? "ديحلل… (حوالي 15 ثانية)" : "حلّل مجاناً"}
          </button>
        </div>
      </form>

      {error ? <p role="alert" className="mt-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}

      {res ? (
        <div className="mt-6 space-y-5 border-t border-ink-800 pt-6">
          {res.summary ? <p className="leading-8">{res.summary}</p> : null}
          <div className="grid gap-5 md:grid-cols-2">
            <Section title="العروض اللي يستخدمها" items={res.offers} />
            <Section title="رسائله وزواياه" items={res.angles} />
            <Section title="نقاط ضعفه" items={res.weaknesses} />
            {res.opportunity ? (
              <div>
                <div className="mb-1.5 text-sm font-semibold text-gold-400">أهم فرصة إلك</div>
                <p className="text-sm leading-7 text-ink-200">{res.opportunity}</p>
              </div>
            ) : null}
          </div>
          {res.sample_idea?.headline ? (
            <div className="rounded-xl border border-gold-700/50 bg-gold-500/5 p-4">
              <div className="text-xs text-gold-400">فكرة إعلانية تجريبية (1 من 6)</div>
              <div className="mt-1 font-bold">{res.sample_idea.headline}</div>
              <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-200">{res.sample_idea.primary_text}</p>
            </div>
          ) : null}
          {res.data_note ? <p className="text-xs text-ink-500">ملاحظة: {res.data_note}</p> : null}

          <div className="relative overflow-hidden rounded-xl border border-ink-700 p-5">
            <div className="pointer-events-none select-none space-y-2 blur-[3px]" aria-hidden="true">
              <div className="h-3 w-2/3 rounded bg-ink-700" /><div className="h-3 w-1/2 rounded bg-ink-700" /><div className="h-3 w-3/4 rounded bg-ink-700" />
              <div className="h-3 w-1/3 rounded bg-ink-700" /><div className="h-3 w-2/3 rounded bg-ink-700" />
            </div>
            <div className="absolute inset-0 grid place-items-center bg-ink-950/60 p-4 text-center">
              <div>
                <Lock className="mx-auto h-5 w-5 text-gold-400" />
                <div className="mt-2 font-bold">5 أفكار إضافية + الجمهور المحتمل + تقدير الميزانية + المقارنة وتقرير PDF</div>
                <Link href="/signup" onClick={cta} className="btn-gold mt-3">سجّل مجاناً وشوف الكل</Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
