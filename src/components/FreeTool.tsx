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

const T = {
  ar: {
    fail: "تعذّر التحليل", notAds: "النص ما يبين إعلانات. افتح صفحة المنافس بمكتبة إعلانات Meta، حدّد الإعلانات وانسخها والصقها هنا.",
    net: "تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية.", open: "افتح صفحة منافسك في", lib: "مكتبة إعلانات Meta", paste: "، انسخ نصوص إعلاناته، والصقها هنا:",
    ph: "مثال: نشط · بدأ عرضه في 1 ديسمبر · عرض خاص: خصم 30% على كل الوجبات… ", privacy: "ما نحفظ النص اللي تلصقه.",
    busy: "ديحلل… (حوالي 15 ثانية)", go: "حلّل مجاناً", offers: "العروض اللي يستخدمها", angles: "رسائله وزواياه", weak: "نقاط ضعفه",
    opp: "أهم فرصة إلك", sample: "فكرة إعلانية تجريبية (1 من 6)", note: "ملاحظة: ",
    locked: "5 أفكار إضافية + الجمهور المحتمل + تقدير الميزانية + المقارنة وتقرير PDF", cta: "سجّل مجاناً وشوف الكل", signup: "/signup",
  },
  en: {
    fail: "Analysis failed", notAds: "That doesn't look like ads. Open the competitor in the Meta Ad Library, select the ads, copy and paste them here.",
    net: "Connection failed. Check your internet and try again.", open: "Open your competitor in the", lib: "Meta Ad Library", paste: ", copy their ad texts and paste them here:",
    ph: "e.g. Active · Started running on Dec 1 · Winter deal: 30% off all meals…", privacy: "We don't store the text you paste.",
    busy: "Analyzing… (about 15 seconds)", go: "Analyze for free", offers: "Offers they use", angles: "Messages & angles", weak: "Weak spots",
    opp: "Your biggest opportunity", sample: "Sample ad idea (1 of 6)", note: "Note: ",
    locked: "5 more ideas + likely audience + budget estimate + comparison & PDF report", cta: "Sign up free to see everything", signup: "/en/signup",
  },
};

export function FreeTool({ lang = "ar" }: { lang?: "ar" | "en" }) {
  const t = T[lang];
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
        body: JSON.stringify({ text, website: hp, lang }),
      });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) setError(b.error ?? t.fail);
      else if (!b.is_ads) setError(t.notAds);
      else setRes(b);
    } catch {
      setError(t.net);
    }
    setLoading(false);
  }

  const cta = () =>
    fetch("/api/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event: "free_tool_cta" }), keepalive: true }).catch(() => {});

  return (
    <div className="rounded-3xl border border-gold-700/60 bg-ink-900/70 p-5 sm:p-8">
      <form onSubmit={run} className="space-y-3">
        <label htmlFor="free-text" className="block text-sm text-ink-300">
          {t.open}{" "}
          <a href="https://www.facebook.com/ads/library/" target="_blank" rel="noopener noreferrer" className="text-gold-400 underline">{t.lib}</a>
          {t.paste}
        </label>
        <textarea
          id="free-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          maxLength={8000}
          required
          className="input min-h-36 resize-y text-sm leading-7"
          placeholder={t.ph}
        />
        <input value={hp} onChange={(e) => setHp(e.target.value)} name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-ink-500">{t.privacy} {text.length}/8000</span>
          <button className="btn-gold px-5" disabled={loading || text.trim().length < 60}>
            <Sparkles className="h-4 w-4" /> {loading ? t.busy : t.go}
          </button>
        </div>
      </form>

      {error ? <p role="alert" className="mt-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}

      {res ? (
        <div className="mt-6 space-y-5 border-t border-ink-800 pt-6">
          {res.summary ? <p className="leading-8">{res.summary}</p> : null}
          <div className="grid gap-5 md:grid-cols-2">
            <Section title={t.offers} items={res.offers} />
            <Section title={t.angles} items={res.angles} />
            <Section title={t.weak} items={res.weaknesses} />
            {res.opportunity ? (
              <div>
                <div className="mb-1.5 text-sm font-semibold text-gold-400">{t.opp}</div>
                <p className="text-sm leading-7 text-ink-200">{res.opportunity}</p>
              </div>
            ) : null}
          </div>
          {res.sample_idea?.headline ? (
            <div className="rounded-xl border border-gold-700/50 bg-gold-500/5 p-4">
              <div className="text-xs text-gold-400">{t.sample}</div>
              <div className="mt-1 font-bold">{res.sample_idea.headline}</div>
              <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-200">{res.sample_idea.primary_text}</p>
            </div>
          ) : null}
          {res.data_note ? <p className="text-xs text-ink-500">{t.note}{res.data_note}</p> : null}

          <div className="relative overflow-hidden rounded-xl border border-ink-700 p-5">
            <div className="pointer-events-none select-none space-y-2 blur-[3px]" aria-hidden="true">
              <div className="h-3 w-2/3 rounded bg-ink-700" /><div className="h-3 w-1/2 rounded bg-ink-700" /><div className="h-3 w-3/4 rounded bg-ink-700" />
              <div className="h-3 w-1/3 rounded bg-ink-700" /><div className="h-3 w-2/3 rounded bg-ink-700" />
            </div>
            <div className="absolute inset-0 grid place-items-center bg-ink-950/60 p-4 text-center">
              <div>
                <Lock className="mx-auto h-5 w-5 text-gold-400" />
                <div className="mt-2 font-bold">{t.locked}</div>
                <Link href={t.signup} onClick={cta} className="btn-gold mt-3">{t.cta}</Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
