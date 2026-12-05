"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 10) return setError("كلمة المرور يجب أن تكون 10 أحرف على الأقل");
    if (password !== confirm) return setError("كلمتا المرور غير متطابقتين");
    setSaving(true);
    const { error } = await createClient().auth.updateUser({ password });
    setSaving(false);
    if (error) {
      setError(/same/i.test(error.message) ? "هذه نفس كلمة المرور القديمة؛ اختر غيرها." : "تعذّر الحفظ: " + error.message);
      return;
    }
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="np">كلمة المرور الجديدة</label>
        <input id="np" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="input"
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="cp">أعد كتابتها</label>
        <input id="cp" type="password" dir="ltr" autoComplete="new-password" minLength={10} required className="input"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <button className="btn-gold w-full" disabled={saving}>{saving ? "جارٍ الحفظ…" : "احفظ وادخل"}</button>
    </form>
  );
}
