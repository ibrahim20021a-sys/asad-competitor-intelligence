"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

const T = {
  ar: { fail: "تعذّر التسجيل", noAuto: "أُنشئ الحساب، لكن تعذّر الدخول تلقائياً. سجّل الدخول يدوياً.", name: "اسمك", company: "اسم الشركة أو الوكالة", email: "البريد الإلكتروني", phone: "رقم الهاتف أو واتساب (اختياري)", pw: "كلمة المرور", pwHint: "10 أحرف على الأقل.", busy: "جارٍ إنشاء حسابك…", go: "أنشئ حسابي وابدأ التجربة", note: "بالتسجيل توافق على استخدام المنصة لتحليل البيانات الإعلانية العامة فقط." },
  en: { fail: "Couldn't sign up", noAuto: "Account created, but auto sign-in failed. Please sign in.", name: "Your name", company: "Company or agency name", email: "Email", phone: "Phone or WhatsApp (optional)", pw: "Password", pwHint: "At least 10 characters.", busy: "Creating your account…", go: "Create my account & start the trial", note: "By signing up you agree to use the platform only to analyze public advertising data." },
};

export function SignupForm({ lang = "ar" }: { lang?: "ar" | "en" }) {
  const t = T[lang];
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          full_name: f.get("full_name"),
          company: f.get("company"),
          email,
          phone: f.get("phone"),
          password,
          website: f.get("website") ?? "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error ?? t.fail);
      const { error: signErr } = await createClient().auth.signInWithPassword({ email, password });
      if (signErr) throw new Error(t.noAuto);
      router.replace("/dashboard?welcome=1");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="full_name">{t.name}</label>
          <input id="full_name" name="full_name" required minLength={2} className="input" autoComplete="name" />
        </div>
        <div>
          <label className="label" htmlFor="company">{t.company}</label>
          <input id="company" name="company" required minLength={2} className="input" autoComplete="organization" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input id="email" name="email" type="email" dir="ltr" required className="input" autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="phone">{t.phone}</label>
        <input id="phone" name="phone" dir="ltr" inputMode="tel" className="input" placeholder="07XX XXX XXXX" autoComplete="tel" />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.pw}</label>
        <input id="password" name="password" type="password" dir="ltr" required minLength={10} className="input" autoComplete="new-password" />
        <p className="mt-1 text-xs text-ink-500">{t.pwHint}</p>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {error ? <p role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <button className="btn-gold w-full" disabled={loading}>{loading ? t.busy : t.go}</button>
      <p className="text-center text-[11px] leading-5 text-ink-500">{t.note}</p>
    </form>
  );
}
