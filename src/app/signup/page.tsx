import type { Metadata } from "next";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";
import { Logo } from "@/components/ui";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import { TRIAL_DAYS } from "@/lib/plans";
import { Track } from "@/components/Track";
import { RefCapture } from "@/components/RefCapture";

export const metadata: Metadata = { title: "ابدأ تجربتك المجانية" };

export default function SignupPage() {
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <Track event="signup_view" />
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex justify-center"><Logo /></Link>
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">ابدأ تجربتك المجانية</h1>
          <p className="mb-6 text-sm text-ink-400">{TRIAL_DAYS} يوماً بكل الميزات، بدون بطاقة دفع.</p>
          <RefCapture banner />
          <GoogleButton label="سجّل بحساب Google" />
          <OrDivider />
          <SignupForm />
        </div>
        <p className="mt-6 text-center text-sm text-ink-400">
          لديك حساب؟ <Link href="/login" className="text-gold-400 hover:underline">سجّل الدخول</Link>
        </p>
      </div>
    </main>
  );
}
