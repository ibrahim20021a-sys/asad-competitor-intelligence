"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function CreateWorkspaceForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ company: f.get("company"), phone: f.get("phone") || null }),
    });
    const body = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) return setError(body.error ?? "تعذّر إنشاء مساحة العمل");
    router.replace("/dashboard?welcome=1");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 text-right">
      <div>
        <label className="label" htmlFor="company">اسم الشركة أو الوكالة</label>
        <input id="company" name="company" required minLength={2} className="input" autoComplete="organization" />
      </div>
      <div>
        <label className="label" htmlFor="phone">رقم الهاتف أو واتساب (اختياري)</label>
        <input id="phone" name="phone" dir="ltr" inputMode="tel" className="input" placeholder="07XX XXX XXXX" autoComplete="tel" />
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <button className="btn-gold w-full" disabled={loading}>{loading ? "جارٍ الإنشاء…" : "ابدأ التجربة المجانية"}</button>
    </form>
  );
}
