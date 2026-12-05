"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
    });
    setLoading(false);
    // لا نكشف هل البريد مسجّل أم لا؛ نعرض الخطأ فقط إن كان تقنياً (مثل كثرة المحاولات)
    if (error && /rate|limit|seconds/i.test(error.message)) {
      setError("محاولات كثيرة. انتظر دقيقة وحاول مرة ثانية.");
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <div className="rounded-lg bg-emerald-950/50 p-4 text-sm leading-7 text-emerald-200">
        إذا كان البريد <span dir="ltr" className="font-mono">{email}</span> مسجّلاً عندنا، وصلك رابط لتغيير كلمة المرور. افتح بريدك (وتأكد من مجلد الرسائل غير المرغوبة).
        <div className="mt-2">ما وصلك شي خلال 10 دقائق؟{" "}
          <a className="font-semibold underline" target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/9647711094000?text=${encodeURIComponent("نسيت كلمة مرور حسابي في اصعد CI: " + email)}`}>راسلنا على واتساب</a> ونرجّع حسابك.
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">البريد الإلكتروني</label>
        <input id="email" dir="ltr" type="email" required autoComplete="email" className="input"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <button className="btn-gold w-full" disabled={loading}>{loading ? "جارٍ الإرسال…" : "أرسل رابط التغيير"}</button>
    </form>
  );
}
