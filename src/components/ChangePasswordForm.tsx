"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function ChangePasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (password.length < 10) return setMsg({ ok: false, text: "كلمة المرور يجب أن تكون 10 أحرف على الأقل" });
    if (password !== confirm) return setMsg({ ok: false, text: "كلمتا المرور غير متطابقتين" });
    setSaving(true);
    const { error } = await createClient().auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setMsg({
        ok: false,
        text: /same/i.test(error.message)
          ? "كلمة المرور الجديدة مطابقة للحالية"
          : /reauth|recent/i.test(error.message)
            ? "لأسباب أمنية سجّل الخروج ثم الدخول مجدداً وأعد المحاولة"
            : "تعذّر تغيير كلمة المرور: " + error.message,
      });
      return;
    }
    setPassword("");
    setConfirm("");
    setMsg({ ok: true, text: "تم تغيير كلمة المرور بنجاح. استخدمها في الدخول القادم." });
  }

  return (
    <form onSubmit={onSubmit} className="card max-w-md space-y-4">
      <div className="font-semibold text-gold-400">تغيير كلمة المرور</div>
      <div>
        <label className="label" htmlFor="np">كلمة المرور الجديدة</label>
        <input id="np" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="input"
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="cp">تأكيد كلمة المرور</label>
        <input id="cp" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="input"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <p className="text-xs text-ink-400">10 أحرف على الأقل. يُفضّل خلط الحروف الكبيرة والصغيرة والأرقام.</p>
      {msg ? (
        <p role="alert" className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-emerald-950/50 text-emerald-300" : "bg-red-950/50 text-red-300"}`}>{msg.text}</p>
      ) : null}
      <button className="btn-gold" disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ كلمة المرور"}</button>
    </form>
  );
}
