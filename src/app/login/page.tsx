import { Suspense } from "react";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">تسجيل الدخول</h1>
          <p className="mb-6 text-sm text-ink-400">أهلاً بعودتك إلى اصعد CI</p>
          {error === "oauth" ? (
            <p className="mb-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">تعذّر الدخول بـ Google. حاول مرة ثانية أو استخدم البريد وكلمة المرور.</p>
          ) : null}
          <GoogleButton />
          <OrDivider />
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
          <div className="mt-4 text-center text-sm">
            <a href="/forgot-password" className="text-ink-400 hover:text-gold-400">نسيت كلمة المرور؟</a>
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-ink-400">جديد هنا؟ <a href="/signup" className="text-gold-400 hover:underline">ابدأ تجربة مجانية</a></p>
      </div>
    </main>
  );
}
