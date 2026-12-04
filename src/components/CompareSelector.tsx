"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnalyzeButton } from "@/components/ActionButtons";

export function CompareSelector({
  competitors,
  selected,
  canRun,
}: {
  competitors: { id: string; name: string; ads: number }[];
  selected: string[];
  canRun: boolean;
}) {
  const router = useRouter();
  const [ids, setIds] = useState<string[]>(selected);

  function toggle(id: string) {
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 8 ? prev : [...prev, id]));
  }

  return (
    <div className="card space-y-4">
      <div className="text-sm text-ink-300">اختر من 2 إلى 8 منافسين:</div>
      <div className="flex flex-wrap gap-2">
        {competitors.map((c) => {
          const on = ids.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggle(c.id)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-ink-600 text-ink-300 hover:border-ink-400"}`}
            >
              {c.name} <span className="text-xs text-ink-400">({c.ads})</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <button
          className="btn-ghost"
          disabled={ids.length < 2}
          onClick={() => router.push(`/compare?ids=${ids.join(",")}`)}
        >
          عرض مؤشرات المقارنة
        </button>
        {canRun ? (
          <AnalyzeButton kind="comparison" competitorIds={ids} disabled={ids.length < 2} label="تشغيل مقارنة بالذكاء الاصطناعي" />
        ) : null}
      </div>
    </div>
  );
}
