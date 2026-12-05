import type { Metadata } from "next";
import Link from "next/link";
import { MagicShow } from "@/components/magic/MagicShow";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { Logo } from "@/components/ui";

export const metadata: Metadata = {
  title: { absolute: "🎩 خدعة سحرية — اصعد CI" },
  description: "اختار كارت بذهنك… وشوف شلون يختفي! لعبة سحر ممتعة من اصعد CI.",
  robots: { index: true, follow: true },
};

export default function MagicPage() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden px-4 pb-16">
      <AuroraBackground />
      <header className="mx-auto flex max-w-5xl items-center justify-between py-4">
        <Link href="/"><Logo /></Link>
        <Link href="/signup" className="btn-gold px-3 py-1.5 text-sm">جرّب المنصة مجاناً</Link>
      </header>
      <div className="mx-auto max-w-5xl pt-6 text-center">
        <h1 className="animate-enter text-3xl font-black sm:text-5xl">🎩 تحب <span className="gold-text">السحر</span>؟</h1>
        <p className="mx-auto mt-3 max-w-xl text-ink-300">جرّب خدعتين وتحدّى ربعك. دز الرابط لصديقك وشوف إذا يعرف السر!</p>
      </div>
      <div className="mx-auto mt-10 max-w-5xl">
        <MagicShow />
      </div>
    </main>
  );
}
