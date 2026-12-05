import type { Metadata } from "next";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "نسيت كلمة المرور" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">نسيت كلمة المرور؟</h1>
          <p className="mb-6 text-sm text-ink-400">اكتب بريدك ونرسلك رابط تختار بيه كلمة مرور جديدة.</p>
          {error === "expired" ? (
            <p className="mb-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">الرابط منتهي أو مستخدم من قبل. اطلب رابطاً جديداً.</p>
          ) : null}
          <ForgotPasswordForm />
        </div>
        <p className="mt-6 text-center text-sm text-ink-400"><a href="/login" className="text-gold-400 hover:underline">رجوع لتسجيل الدخول</a></p>
      </div>
    </main>
  );
}
