"use client";

import { useState } from "react";

export function EmailPrefs({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function toggle() {
    const next = !on;
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email_reports: next }),
    });
    setSaving(false);
    if (res.ok) {
      setOn(next);
      setMsg(next ? "راح يوصلك التقرير الأسبوعي كل أحد." : "أوقفنا التقرير الأسبوعي. تذكيرات الاشتراك تبقى تصل للمدير.");
    } else setMsg("تعذّر الحفظ، حاول مرة ثانية.");
  }

  return (
    <div className="card max-w-md space-y-3">
      <div className="font-semibold text-gold-400">الإيميلات</div>
      <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
        <span>التقرير الأسبوعي عن المنافسين (كل أحد)</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          disabled={saving}
          onClick={toggle}
          className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-gold-500" : "bg-ink-700"}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "right-0.5" : "right-[1.375rem]"}`} />
        </button>
      </label>
      {msg ? <p className="text-xs text-ink-400">{msg}</p> : null}
    </div>
  );
}
