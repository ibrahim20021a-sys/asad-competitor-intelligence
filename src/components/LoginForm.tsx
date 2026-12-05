"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/browser";

const T = {
  ar: { bad: "البريد الإلكتروني أو كلمة المرور غير صحيحة", banned: "هذا الحساب معطّل. تواصل مع المدير.", fail: "تعذّر تسجيل الدخول: ", email: "البريد الإلكتروني", pw: "كلمة المرور", busy: "جارٍ الدخول…", go: "تسجيل الدخول" },
  en: { bad: "Wrong email or password", banned: "This account is disabled. Contact your admin.", fail: "Couldn't sign in: ", email: "Email", pw: "Password", busy: "Signing in…", go: "Sign in" },
};

export function LoginForm({ lang = "ar" }: { lang?: "ar" | "en" }) {
  const t = T[lang];
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) {
      setError(
        /invalid/i.test(error.message)
          ? t.bad
          : /banned/i.test(error.message)
            ? t.banned
            : t.fail + error.message,
      );
      return;
    }
    const next = params.get("next");
    router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">{t.email}</label>
        <input id="email" dir="ltr" type="email" required autoComplete="email" className="input"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.pw}</label>
        <input id="password" dir="ltr" type="password" required autoComplete="current-password" className="input"
          value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error ? <p role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <button className="btn-gold w-full" disabled={loading}>{loading ? t.busy : t.go}</button>
    </form>
  );
}
