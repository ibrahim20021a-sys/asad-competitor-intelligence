"use client";

import { useState } from "react";

type Action = "test" | "run" | "weekly_now";

export function NotificationsPanel({ configured }: { configured: boolean }) {
  const [busy, setBusy] = useState<Action | null>(null);
  const [out, setOut] = useState<string | null>(null);

  async function go(action: Action) {
    setBusy(action);
    setOut(null);
    const res = await fetch("/api/platform/notifications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const b = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return setOut("❌ " + (b.error ?? "فشل"));
    if (action === "test") return setOut(`✅ أُرسلت رسالة تجريبية إلى ${b.to}`);
    setOut(
      b.emailConfigured
        ? `✅ تذكيرات: ${b.reminders} · تقارير أسبوعية: ${b.weekly} · تخطّي (مرسلة سابقاً أو بلا منافسين): ${b.skipped} · فشل: ${b.failed}${b.errors?.length ? "\n" + b.errors.join("\n") : ""}`
        : "⚠️ الإيميل غير مفعّل: أضف مفتاح Resend من «إعدادات API».",
    );
  }

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold text-gold-400">الإيميلات التلقائية</div>
        <span className={`text-xs ${configured ? "text-emerald-400" : "text-red-400"}`}>{configured ? "مفعّلة" : "غير مفعّلة"}</span>
      </div>
      <p className="text-sm leading-7 text-ink-300">
        كل يوم الساعة 7 صباحاً بتوقيت بغداد: تذكير قبل انتهاء التجربة أو الاشتراك. وكل أحد: تقرير أسبوعي لمشتركي «المحترفة» و«الوكالات» ومن بالتجربة. لا تُرسل نفس الرسالة مرتين.
      </p>
      <div className="flex flex-wrap gap-2">
        <button className="btn-ghost" disabled={!!busy || !configured} onClick={() => go("test")}>{busy === "test" ? "…" : "أرسل لي رسالة تجريبية"}</button>
        <button className="btn-ghost" disabled={!!busy || !configured} onClick={() => go("run")}>{busy === "run" ? "…" : "شغّل التذكيرات الآن"}</button>
        <button className="btn-ghost" disabled={!!busy || !configured} onClick={() => go("weekly_now")}>{busy === "weekly_now" ? "…" : "أرسل التقرير الأسبوعي الآن"}</button>
      </div>
      {out ? <pre className="whitespace-pre-wrap rounded-lg bg-ink-900 p-3 text-xs">{out}</pre> : null}
    </div>
  );
}
