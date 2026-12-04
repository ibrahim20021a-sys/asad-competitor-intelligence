"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lightbulb } from "lucide-react";
import { apiCall } from "@/components/client-api";

export function IdeasRunner({
  competitors,
  clientId,
}: {
  competitors: { id: string; name: string; ads: number }[];
  clientId?: string;
}) {
  const router = useRouter();
  const usable = competitors.filter((c) => c.ads > 0);
  const [ids, setIds] = useState<string[]>(usable.slice(0, 8).map((c) => c.id));
  const [brief, setBrief] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const { id } = await apiCall<{ id: string }>("/api/analyses", "POST", {
        kind: "ideas",
        competitorIds: ids,
        clientId: clientId ?? null,
        brief: brief.trim() || null,
      });
      router.push(`/analyses/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  if (usable.length === 0) {
    return <p className="text-sm text-ink-400">أضف إعلانات للمنافسين أولاً؛ الأفكار تُبنى على إعلاناتهم الفعلية.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {usable.map((c) => {
          const on = ids.includes(c.id);
          return (
            <button key={c.id} type="button"
              onClick={() => setIds((p) => (on ? p.filter((x) => x !== c.id) : p.length >= 8 ? p : [...p, c.id]))}
              className={`rounded-full border px-3 py-1 text-xs ${on ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-ink-600 text-ink-400"}`}>
              {c.name} ({c.ads})
            </button>
          );
        })}
      </div>
      <textarea className="input" rows={2} value={brief} onChange={(e) => setBrief(e.target.value)}
        placeholder="اختياري: هدف الحملة أو العرض الحالي للعميل (مثال: حملة رمضان، خصم 20% على الطلب الأول)" />
      <button className="btn-gold" disabled={loading || ids.length === 0} onClick={run}>
        <Lightbulb className={loading ? "h-4 w-4 animate-pulse" : "h-4 w-4"} />
        {loading ? "جارٍ توليد الأفكار… (قد يستغرق 30 ثانية)" : "توليد أفكار إعلانية"}
      </button>
      {error ? <p className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}
