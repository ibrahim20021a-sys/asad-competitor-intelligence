import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/ui";

export const metadata: Metadata = { title: "تسجيل الدخول" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(ellipse_at_top,rgba(212,175,55,0.12),transparent_60%)] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card">
          <h1 className="mb-1 text-lg font-bold">تسجيل الدخول</h1>
          <p className="mb-6 text-sm text-ink-400">منصة تحليل المنافسين — شركة اصعد للإعلانات والتسويق الرقمي</p>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-sm text-ink-400">جديد هنا؟ <a href="/signup" className="text-gold-400 hover:underline">ابدأ تجربة مجانية</a></p>
      </div>
    </main>
  );
}
