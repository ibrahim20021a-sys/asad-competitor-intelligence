"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Check, Lock, X } from "lucide-react";

export interface OnboardingStep {
  title: string;
  hint: string;
  href: string;
  done: boolean;
  locked?: boolean;
}

/** قائمة «ابدأ من هنا» للزبون الجديد؛ تختفي لما يكمل الخطوات أو يخفيها. */
export function OnboardingChecklist({ orgId, steps }: { orgId: string; steps: OnboardingStep[] }) {
  const key = `onboarding-hidden:${orgId}`;
  const stored = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(key) === "1";
      } catch {
        return false;
      }
    },
    () => true, // على الخادم: مخفية حتى نقرأ تفضيل المتصفح
  );
  const [dismissed, setHidden] = useState(false);
  const hidden = stored || dismissed;

  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;
  const next = steps.find((s) => !s.done && !s.locked);
  const pct = Math.round((done / steps.length) * 100);

  return (
    <div className="mb-6 rounded-2xl border border-gold-700/60 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.10),transparent_60%)] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-lg font-bold">ابدأ من هنا 🚀</div>
          <p className="mt-1 text-sm text-ink-300">
            {done === 0 ? "4 خطوات بسيطة وتطلع بأول تحليل وأفكار إعلانية لمنافسك." : `خلصت ${done} من ${steps.length} — كمّل!`}
          </p>
        </div>
        <button
          aria-label="إخفاء"
          className="rounded-lg p-1 text-ink-500 hover:bg-ink-800 hover:text-ink-200"
          onClick={() => {
            try { localStorage.setItem(key, "1"); } catch {}
            setHidden(true);
          }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink-800">
        <div className="h-full rounded-full bg-gold-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <ol className="stagger mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => {
          const isNext = s === next;
          return (
            <li key={s.title}>
              <Link
                href={s.locked ? "/subscription" : s.href}
                className={`flex h-full gap-3 rounded-xl border p-3 transition ${
                  s.done ? "border-emerald-900/60 bg-emerald-950/20" : isNext ? "glow-border border-gold-500 bg-gold-500/5 hover:bg-gold-500/10" : "border-ink-700 hover:border-ink-500"
                }`}
              >
                <span
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold ${
                    s.done ? "bg-emerald-600 text-white" : isNext ? "bg-gold-500 text-black" : "bg-ink-800 text-ink-400"
                  }`}
                >
                  {s.done ? <Check className="h-4 w-4" /> : s.locked ? <Lock className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span>
                  <span className={`block text-sm font-semibold ${s.done ? "text-ink-400 line-through" : ""}`}>{s.title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-ink-400">{s.locked ? "متوفرة بباقة أعلى" : s.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
