import type { Metadata } from "next";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { Logo } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "كلمة مرور جديدة" };

export default async function ResetPasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/forgot-password?error=expired");
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden p-4">
      <AuroraBackground />
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card glow-border animate-enter bg-ink-850/80 backdrop-blur-xl">
          <h1 className="mb-1 text-lg font-bold">اختر كلمة مرور جديدة</h1>
          <p className="mb-6 text-sm text-ink-400" dir="auto">للحساب: <span dir="ltr" className="font-mono">{user.email}</span></p>
          <ResetPasswordForm />
        </div>
      </div>
    </main>
  );
}
