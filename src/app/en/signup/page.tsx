import type { Metadata } from "next";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import Link from "next/link";
import { SignupForm } from "@/components/SignupForm";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";
import { TRIAL_DAYS } from "@/lib/plans";
import { Track } from "@/components/Track";
import { RefCapture } from "@/components/RefCapture";

export const metadata: Metadata = { title: "Start your free trial" };

export default function EnSignup() {
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <Track event="signup_view" />
      <div className="w-full max-w-md">
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">Start your free trial</h1>
          <p className="mb-6 text-sm text-ink-400">{TRIAL_DAYS} days with every feature. No credit card.</p>
          <RefCapture banner lang="en" />
          <GoogleButton lang="en" label="Sign up with Google" />
          <OrDivider lang="en" />
          <SignupForm lang="en" />
          <p className="mt-4 text-center text-xs text-ink-500">Note: the dashboard is in Arabic. AI Studio and the assistant can write in English.</p>
        </div>
        <p className="mt-6 text-center text-sm text-ink-400">
          Have an account? <Link href="/en/login" className="text-gold-400 hover:underline">Sign in</Link> · <Link href="/" className="hover:text-gold-400" lang="ar">العربية</Link>
        </p>
      </div>
    </main>
  );
}
