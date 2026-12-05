import type { Metadata } from "next";
import Link from "next/link";
import {
  Lightbulb,
  LineChart,
  FileText,
  ClipboardPaste,
  ImagePlus,
  Briefcase,
  ShieldCheck,
  Check,
  ArrowLeft,
  Wand2,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { PAID_PLANS, PLANS, TRIAL_DAYS } from "@/lib/plans";
import { FreeTool } from "@/components/FreeTool";
import { Track } from "@/components/Track";
import { RefCapture } from "@/components/RefCapture";
import { InstallApp } from "@/components/InstallApp";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { Reveal } from "@/components/fx/Reveal";
import { Radar } from "@/components/fx/Radar";
import { Tilt } from "@/components/fx/Tilt";
import { MagicShow } from "@/components/magic/MagicShow";

export const metadata: Metadata = {
  title: { absolute: "اصعد CI — اعرف شنو يعلن منافسك وتفوّق عليه" },
  description:
    "منصة عربية تحلل إعلانات منافسيك على فيسبوك وإنستغرام بالذكاء الاصطناعي، وتقدّر نشاطهم، وتكتب لك أفكاراً إعلانية جاهزة بلهجتك.",
  robots: { index: true, follow: true },
};

const FEATURES = [
  { icon: ClipboardPaste, title: "كل إعلانات المنافس بلصقة وحدة", text: "انسخ صفحة المنافس من مكتبة إعلانات Meta والصقها؛ المنصة تستخرج كل إعلان بتاريخه وحالته وتمنع التكرار." },
  { icon: Lightbulb, title: "أفكار إعلانية بلهجتك", text: "6 أفكار جاهزة للنشر بلهجة عراقية، لكل فكرة نص وعنوان وزر واتجاه تصميم، مبنية على ثغرات منافسيك الحقيقية." },
  { icon: LineChart, title: "تتبّع التغيّرات أسبوعياً", text: "شوف متى يطلق منافسك عرضاً جديداً ومتى يوقفه، مع رسم لنشاطه خلال 12 أسبوعاً." },
  { icon: ImagePlus, title: "حلّل التصاميم من الصور", text: "ارفع لقطة شاشة لإعلان؛ الذكاء الاصطناعي يقرأ النص والعرض ويصف التصميم والألوان ويعطي ملاحظات مهنية." },
  { icon: FileText, title: "تقارير PDF بهويتك", text: "تقرير جاهز للعميل بغلاف وملخص تنفيذي ومقارنة وأفكار — للوكالات اللي تبيع التحليل لعملائها." },
  { icon: Wand2, title: "ستوديو الذكاء الاصطناعي", text: "اكتب نصوص إعلاناتك وسيناريوهات الريلز وخطة محتوى الشهر بلهجتك، وصمّم صور إعلانات من وصف بسيط." },
  { icon: Briefcase, title: "مساحة لكل عميل", text: "رتّب المنافسين حسب عملائك، وكل عميل له مقارنته وأفكاره وتقريره المستقل." },
];

const AUDIENCES = [
  { title: "أصحاب المشاريع", text: "مطاعم، متاجر، عيادات، عقارات… اعرف شنو يسوي منافسك قبل ما تصرف دينار على الإعلان." },
  { title: "المسوّقون المستقلون", text: "قدّم لعملائك تحليلاً احترافياً وأفكاراً جاهزة بساعة بدل يومين من البحث اليدوي." },
  { title: "الوكالات الإعلانية", text: "تقارير بهويتك، مساحات للعملاء، وفريق كامل على حساب واحد — خدمة جديدة تبيعها." },
];

const FAQ = [
  { q: "من وين تجي البيانات؟", a: "من مكتبة إعلانات Meta العامة الرسمية فقط — نفس الإعلانات اللي يقدر أي شخص يشوفها. ما نصل لحسابات المنافسين أو أي بيانات سرية." },
  { q: "هل تعرفون ميزانية المنافس الحقيقية؟", a: "لا، ولا أحد يعرفها من البيانات العامة. نعطيك تقديراً بنطاقات وسيناريوهات مع درجة ثقة وطريقة الحساب مكتوبة بوضوح." },
  { q: "هل الأفكار الإعلانية تخترع عروضاً لمشروعي؟", a: "لا. أي سعر أو عرض يخص مشروعك يُترك فراغاً [بين قوسين] لتكتبه أنت. الأفكار مبنية على ما ينشره منافسوك فعلاً." },
  { q: "شلون أدفع؟", a: "بالدينار العراقي عبر زين كاش أو تحويل مصرفي. بعد التجربة المجانية تختار باقتك ونفعّلها لك خلال ساعات." },
  { q: "أقدر ألغي؟", a: "الاشتراك شهري بدون التزام. إذا ما جددت، تبقى بياناتك محفوظة وتقدر ترجع متى ما تريد." },
];

export default function Landing() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <Track event="landing_view" />
      <RefCapture />
      {/* شريط علوي */}
      <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Logo />
          <nav className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
            <a href="#pricing" className="hidden px-3 text-sm text-ink-300 hover:text-gold-400 sm:inline">الأسعار</a>
            <a href="#faq" className="hidden px-3 text-sm text-ink-300 hover:text-gold-400 sm:inline">أسئلة شائعة</a>
            <a href="#magic" className="hidden px-3 text-sm text-ink-300 hover:text-gold-400 md:inline">🎩 سحر</a>
            <Link href="/en" className="px-2 text-xs text-ink-300 hover:text-gold-400 sm:px-3 sm:text-sm" lang="en">English</Link>
            <Link href="/login" className="btn-ghost px-3 py-1.5 text-xs sm:text-sm">دخول</Link>
            <Link href="/signup" className="btn-gold px-3 py-1.5 text-xs sm:text-sm">جرّب مجاناً</Link>
          </nav>
        </div>
      </header>

      {/* البطل */}
      <section className="relative isolate overflow-hidden">
        <AuroraBackground fixed={false} intensity={1.2} />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-6 -z-10 -translate-x-1/2 opacity-25 [mask-image:radial-gradient(circle,#000_30%,transparent_65%)]">
          <Radar size={720} labels={false} />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:pt-24">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-gold-700/60 bg-gold-500/5 px-3 py-1 text-xs text-gold-300">
            أول منصة عربية لتحليل إعلانات المنافسين
          </div>
          <h1 className="animate-enter mx-auto max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
            اعرف شنو يعلن منافسك…
            <br />
            <span className="gold-text">وتفوّق عليه</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-ink-300">
            اصعد CI تحلل إعلانات منافسيك على فيسبوك وإنستغرام بالذكاء الاصطناعي، تقدّر حجم نشاطهم، وتكتب لك أفكاراً إعلانية جاهزة بلهجتك — بدقائق، مو أيام.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/signup" className="btn-gold px-6 py-3 text-base">
              ابدأ تجربة {TRIAL_DAYS} يوماً مجاناً <ArrowLeft className="h-4 w-4" />
            </Link>
            <a href="#try" className="btn-ghost px-6 py-3 text-base">جرّب التحليل الآن ↓</a>
          </div>
          <p className="mt-4 text-xs text-ink-500">بدون بطاقة دفع • تلغي متى ما تريد • بيانات عامة ورسمية فقط</p>

          <Tilt className="relative mx-auto mt-14 max-w-5xl"><div className="animate-float relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gold-500/10 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/landing-ideas.jpg"
              alt="صفحة الأفكار الإعلانية في اصعد CI — بيانات توضيحية"
              className="relative w-full rounded-2xl border border-ink-700 shadow-2xl shadow-black/60"
              loading="eager"
            />
            <p className="relative mt-2 text-[11px] text-ink-500">لقطة حقيقية من المنصة ببيانات توضيحية.</p>
          </div></Tilt>
        </div>
      </section>

      {/* الأداة المجانية */}
      <section id="try" className="mx-auto max-w-4xl scroll-mt-20 px-4 pt-16">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 inline-flex rounded-full border border-gold-700/60 bg-gold-500/5 px-3 py-1 text-xs text-gold-300">مجاناً وبدون تسجيل</div>
          <h2 className="text-3xl font-bold">جرّب هسه: حلّل إعلانات منافسك بـ 15 ثانية</h2>
          <p className="mt-3 text-ink-400">الصق نصوص إعلاناته، وشوف عروضه ونقاط ضعفه وفكرة إعلانية تواجهه.</p>
        </div>
        <FreeTool />
      </section>

      {/* كيف تعمل */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-20">
        <Reveal><h2 className="text-center text-3xl font-bold">3 خطوات وتعرف كل شي</h2></Reveal>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            ["1", "أضف منافسيك", "اسم المنافس ورابط صفحته. والصق إعلاناته من مكتبة إعلانات Meta بضغطة."],
            ["2", "حلّل بالذكاء الاصطناعي", "الرسائل، العروض، الجمهور المحتمل، تقدير الميزانية، ومقارنة كل المنافسين."],
            ["3", "اطلع بأفكار جاهزة", "6 أفكار إعلانية بلهجتك تواجه منافسيك، وتقرير PDF ترسله للعميل أو للفريق."],
          ].map(([n, t, d]) => (
            <div key={n} className="card relative pt-10">
              <span className="absolute -top-5 right-5 grid h-10 w-10 place-items-center rounded-xl bg-gold-500 text-lg font-black text-black">{n}</span>
              <h3 className="text-lg font-bold">{t}</h3>
              <p className="mt-2 text-sm leading-7 text-ink-300">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* الميزات */}
      <section className="border-y border-ink-800 bg-ink-900/50">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <Reveal><h2 className="text-center text-3xl font-bold">كل اللي تحتاجه حتى تسبق منافسك</h2></Reveal>
          <Reveal className="mt-12"><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card group hover:-translate-y-1">
                <Icon className="h-6 w-6 text-gold-400 transition duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(212,175,55,.7)]" />
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-ink-300">{text}</p>
              </div>
            ))}
          </div></Reveal>
          <Reveal className="mx-auto mt-10 max-w-3xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing-tracking.jpg" alt="رسم تتبّع تغيّرات إعلانات المنافس — بيانات توضيحية" className="w-full rounded-2xl border border-ink-700" loading="lazy" />
          </Reveal>
        </div>
      </section>

      {/* لمن */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <Reveal><h2 className="text-center text-3xl font-bold">لمن هاي المنصة؟</h2></Reveal>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {AUDIENCES.map((a) => (
            <div key={a.title} className="rounded-2xl border border-ink-700 p-6">
              <h3 className="font-bold text-gold-400">{a.title}</h3>
              <p className="mt-2 text-sm leading-7 text-ink-300">{a.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* الأسعار */}
      <section id="pricing" className="border-t border-ink-800 bg-ink-900/50">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <Reveal><h2 className="text-center text-3xl font-bold">أسعار تناسب السوق المحلي</h2></Reveal>
          <p className="mt-3 text-center text-sm text-ink-400">ابدأ بتجربة {TRIAL_DAYS} يوماً مجاناً، وبعدها اختر باقتك. الدفع بالدينار بسعر اليوم.</p>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {PAID_PLANS.map((id) => {
              const p = PLANS[id];
              const featured = id === "pro";
              return (
                <div key={id} className={`relative flex flex-col rounded-2xl border p-6 ${featured ? "glow-border border-gold-500 bg-gold-500/5 shadow-lg shadow-gold-500/10" : "border-ink-700 bg-ink-850 transition hover:-translate-y-1 hover:border-gold-700"}`}>
                  {featured ? <span className="absolute -top-3 right-6 rounded-full bg-gold-500 px-3 py-0.5 text-xs font-bold text-black">الأكثر اختياراً</span> : null}
                  <div className="text-sm text-ink-400">{p.tagline}</div>
                  <h3 className="mt-1 text-xl font-bold">{p.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-black text-gold-400">{p.priceUsd}$</span>
                    <span className="text-sm text-ink-400">/ شهرياً</span>
                  </div>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {p.features.map((f) => (
                      <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />{f}</li>
                    ))}
                  </ul>
                  <Link href="/signup" className={`mt-6 ${featured ? "btn-gold" : "btn-ghost"}`}>ابدأ مجاناً</Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* لعبة السحر */}
      <section id="magic" className="mx-auto max-w-5xl scroll-mt-20 px-4 py-20">
        <Reveal className="mb-10 text-center">
          <div className="mx-auto mb-3 inline-flex rounded-full border border-gold-700/60 bg-gold-500/5 px-3 py-1 text-xs text-gold-300">استراحة ممتعة 🎩</div>
          <h2 className="text-3xl font-bold">تحب <span className="gold-text">السحر</span>؟ جرّب هاي</h2>
          <p className="mt-3 text-ink-400">اختار كارت بذهنك… وخلي الساحر يخليه يختفي.</p>
        </Reveal>
        <Reveal><MagicShow /></Reveal>
      </section>

      {/* الشفافية */}
      <section className="mx-auto max-w-4xl px-4 py-20">
        <div className="flex flex-col gap-5 rounded-3xl border border-gold-700/50 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.12),transparent_60%)] p-8 sm:flex-row sm:items-start">
          <ShieldCheck className="h-10 w-10 shrink-0 text-gold-400" />
          <div>
            <h2 className="text-2xl font-bold">صادقين بالأرقام</h2>
            <p className="mt-3 leading-8 text-ink-300">
              ما نبيعك أرقام وهمية. كل إعلان مصدره مكتبة إعلانات Meta العامة، وكل تقدير للميزانية مكتوب كنطاق مع درجة ثقة وطريقة الحساب.
              الجمهور المحتمل نقول عنه «استنتاج» لأنه استنتاج. والأفكار ما تخترع عروضاً لمشروعك.
            </p>
          </div>
        </div>
      </section>

      {/* الأسئلة */}
      <section id="faq" className="mx-auto max-w-3xl px-4 pb-20">
        <Reveal><h2 className="text-center text-3xl font-bold">أسئلة شائعة</h2></Reveal>
        <div className="mt-10 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-ink-700 bg-ink-850 p-5">
              <summary className="cursor-pointer list-none font-semibold marker:hidden group-open:text-gold-400">{f.q}</summary>
              <p className="mt-3 text-sm leading-7 text-ink-300">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* دعوة أخيرة */}
      <section className="border-t border-ink-800">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-3xl font-black sm:text-4xl">منافسك ديعلن هسه. <span className="gold-text">إنت شنو تنتظر؟</span></h2>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/signup" className="btn-gold px-8 py-3 text-base">ابدأ تجربتك المجانية</Link>
            <InstallApp />
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-500 sm:flex-row">
          <div>© {new Date().getFullYear()} اصعد للإعلانات والتسويق الرقمي</div>
          <div className="flex gap-4">
            <Link href="/privacy" className="hover:text-gold-400">سياسة الخصوصية</Link>
            <Link href="/terms" className="hover:text-gold-400">شروط الاستخدام</Link>
          </div>
          <div>البيانات من مكتبة إعلانات Meta العامة. المنصة غير تابعة لـ Meta.</div>
        </div>
      </footer>
    </div>
  );
}
