import { Suspense } from "react";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { GoogleButton, OrDivider } from "@/components/GoogleButton";

export const metadata: Metadata = { title: "Sign in" };

export default async function EnLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <div className="w-full max-w-sm">
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">Sign in</h1>
          <p className="mb-6 text-sm text-ink-400">Welcome back to Asad CI</p>
          {error === "oauth" ? <p className="mb-4 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">Google sign-in failed. Try again or use email and password.</p> : null}
          <GoogleButton lang="en" label="Continue with Google" />
          <OrDivider lang="en" />
          <Suspense fallback={null}>
            <LoginForm lang="en" />
          </Suspense>
          <div className="mt-4 text-center text-sm"><Link href="/forgot-password" className="text-ink-400 hover:text-gold-400">Forgot password? (AR)</Link></div>
        </div>
        <p className="mt-6 text-center text-sm text-ink-400">New here? <Link href="/en/signup" className="text-gold-400 hover:underline">Start a free trial</Link></p>
      </div>
    </main>
  );
}
