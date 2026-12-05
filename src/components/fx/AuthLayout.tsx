import Link from "next/link";
import { Check } from "lucide-react";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { Radar } from "@/components/fx/Radar";
import { Logo } from "@/components/ui";

const COPY = {
  ar: {
    title: "رادار منافسيك شغّال 24 ساعة",
    sub: "كل عرض جديد، كل إعلان يتوقف، كل فكرة يجرّبها منافسك — تلقطها قبل غيرك.",
    points: ["تحليل إعلانات فيسبوك وإنستغرام وتيك توك", "أفكار إعلانية جاهزة بلهجتك", "تقارير باسم شركتك تدزها برابط"],
    home: "/",
  },
  en: {
    title: "Your competitor radar, always on",
    sub: "Every new offer, every paused ad, every idea your competitor tests — catch it first.",
    points: ["Facebook, Instagram & TikTok ad analysis", "Ready-to-run ad ideas", "Branded reports shared by link"],
    home: "/en",
  },
};

/** تخطيط صفحات الدخول: لوحة «الرادار» المميزة + النموذج. */
export function AuthLayout({ children, lang = "ar" }: { children: React.ReactNode; lang?: "ar" | "en" }) {
  const t = COPY[lang];
  return (
    <main className="relative isolate grid min-h-screen overflow-hidden lg:grid-cols-2">
      <AuroraBackground />
      <section className="relative hidden flex-col justify-between border-ink-800 p-10 lg:flex lg:border-e">
        <Link href={t.home}><Logo /></Link>
        <div className="flex flex-col items-center text-center">
          <div className="animate-fade"><Radar size={340} labels={lang === "ar"} /></div>
          <h2 className="animate-enter mt-6 text-3xl font-black leading-tight"><span className="gold-text">{t.title}</span></h2>
          <p className="mt-3 max-w-md text-sm leading-7 text-ink-300">{t.sub}</p>
          <ul className="stagger mt-6 space-y-2 text-sm">
            {t.points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-ink-200">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-gold-500/15"><Check className="h-3 w-3 text-gold-400" /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-500">{lang === "ar" ? "بيانات عامة ورسمية فقط — بدون أرقام وهمية." : "Public, official data only — no fake numbers."}</p>
      </section>
      <section className="grid place-items-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex justify-center lg:hidden">
            <Link href={t.home}><Logo /></Link>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
