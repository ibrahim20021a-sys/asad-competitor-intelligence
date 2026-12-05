import Link from "next/link";
import { ArrowRight, Bot, Briefcase, Check, ClipboardPaste, FileText, ImagePlus, Lightbulb, LineChart, ShieldCheck, Wand2 } from "lucide-react";
import { PAID_PLANS, PLANS, TRIAL_DAYS, type PlanId } from "@/lib/plans";
import { FreeTool } from "@/components/FreeTool";
import { Track } from "@/components/Track";
import { RefCapture } from "@/components/RefCapture";
import { InstallApp } from "@/components/InstallApp";
import { AuroraBackground } from "@/components/fx/AuroraBackground";
import { Reveal } from "@/components/fx/Reveal";
import { Radar } from "@/components/fx/Radar";
import { Tilt } from "@/components/fx/Tilt";

const FEATURES = [
  { icon: ClipboardPaste, title: "All competitor ads in one paste", text: "Copy a competitor's page from the Meta Ad Library and paste it. Every ad is extracted with its dates and status, without duplicates." },
  { icon: Lightbulb, title: "Ad ideas in your audience's dialect", text: "6 ready-to-run ideas with copy, headline, CTA and design direction, built on your competitors' real gaps." },
  { icon: Wand2, title: "AI Studio", text: "Write ad copy, reels scripts and a monthly content calendar in minutes, and generate ad images from a short description." },
  { icon: Bot, title: "AI assistant", text: "Ask \"what's my competitors' strongest offer?\" and get answers from your own saved data." },
  { icon: LineChart, title: "Weekly change tracking", text: "See when a competitor launches or stops an offer, with a 12-week activity chart." },
  { icon: ImagePlus, title: "Analyze creatives from screenshots", text: "Upload an ad screenshot: AI reads the copy and offer and describes the design." },
  { icon: FileText, title: "Branded PDF reports", text: "Client-ready report with cover, executive summary, comparison and ideas." },
  { icon: Briefcase, title: "A workspace per client", text: "Organize competitors by client, each with its own comparison, ideas and report." },
];

const PLAN_EN: Record<PlanId, { name: string; tagline: string; features: string[] }> = {
  trial: { name: "Free trial", tagline: "", features: [] },
  starter: {
    name: "Starter",
    tagline: "For small businesses",
    features: [`${PLANS.starter.competitors} competitors`, `${PLANS.starter.aiAnalysesPerMonth} AI credits / month`, "Content, offers & audience analysis", "Budget estimates & comparison", "Studio: ad copy, scripts & calendar", "PDF reports", `${PLANS.starter.members} users`],
  },
  pro: {
    name: "Pro",
    tagline: "For marketers & freelancers",
    features: [`${PLANS.pro.competitors} competitors`, `${PLANS.pro.aiAnalysesPerMonth} AI credits / month`, "Everything in Starter", "Ad ideas generator", "Change tracking", "Client workspaces", "Weekly email report", "AI ad images", `${PLANS.pro.members} users`],
  },
  agency: {
    name: "Agency",
    tagline: "For agencies",
    features: [`${PLANS.agency.competitors} competitors`, `${PLANS.agency.aiAnalysesPerMonth} AI credits / month`, "Everything in Pro", "Branded client reports", `${PLANS.agency.members} users`],
  },
};

const FAQ = [
  { q: "Where does the data come from?", a: "Only from the official, public Meta Ad Library — the same ads anyone can see. We never access competitors' accounts or private data." },
  { q: "Do you know my competitor's real budget?", a: "No — nobody can from public data. We give ranges and scenarios with a confidence level, and the method is written out clearly." },
  { q: "Will the AI invent offers for my business?", a: "No. Any price or offer for your business is left as a [placeholder] for you to fill in." },
  { q: "How do I pay?", a: "After the free trial, pick a plan and we activate it within hours. Local payment methods in Iraq are supported; contact us on WhatsApp for other options." },
  { q: "Can I cancel?", a: "Plans are monthly with no commitment. If you don't renew, your data stays saved and you can come back anytime." },
];

function Logo() {
  return (
    <div className="flex items-center gap-2" dir="ltr">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gold-500 text-lg font-black text-black">ص</div>
      <div className="leading-tight">
        <div className="text-sm font-bold"><span className="gold-text">AS</span>عد CI</div>
        <div className="text-[11px] text-ink-400">Competitor Intelligence</div>
      </div>
    </div>
  );
}

export default function EnglishLanding() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <Track event="landing_view" />
      <RefCapture />
      <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/en"><Logo /></Link>
          <nav className="flex items-center gap-1.5 whitespace-nowrap sm:gap-2">
            <a href="#pricing" className="hidden px-3 text-sm text-ink-300 hover:text-gold-400 sm:inline">Pricing</a>
            <Link href="/" className="px-3 text-sm text-ink-300 hover:text-gold-400" lang="ar">العربية</Link>
            <Link href="/en/login" className="btn-ghost px-3 py-1.5">Sign in</Link>
            <Link href="/en/signup" className="btn-gold px-3 py-1.5">Try free</Link>
          </nav>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <AuroraBackground fixed={false} intensity={1.2} />
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-6 -z-10 -translate-x-1/2 opacity-25 [mask-image:radial-gradient(circle,#000_30%,transparent_65%)]">
          <Radar size={720} labels={false} />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 pb-10 pt-16 text-center sm:pt-24">
          <div className="mx-auto mb-5 inline-flex rounded-full border border-gold-700/60 bg-gold-500/5 px-3 py-1 text-xs text-gold-300">Competitor ad intelligence for MENA</div>
          <h1 className="animate-enter mx-auto max-w-3xl text-4xl font-black leading-tight sm:text-6xl">
            See what your competitors advertise… <br /><span className="gold-text">and beat them</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-ink-300">
            Asad CI analyzes your competitors&apos; Facebook &amp; Instagram ads with AI, estimates their activity, and writes ready-to-run ad ideas — in minutes, not days.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/en/signup" className="btn-gold px-6 py-3 text-base">Start your {TRIAL_DAYS}-day free trial <ArrowRight className="h-4 w-4" /></Link>
            <a href="#try" className="btn-ghost px-6 py-3 text-base">Try the analysis now ↓</a>
          </div>
          <p className="mt-4 text-xs text-ink-500">No credit card • Cancel anytime • Public, official data only</p>
          <Tilt className="relative mx-auto mt-14 max-w-5xl"><div className="animate-float relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gold-500/10 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing-ideas.jpg" alt="Asad CI ad ideas screen — demo data" className="relative w-full rounded-2xl border border-ink-700 shadow-2xl shadow-black/60" />
            <p className="relative mt-2 text-[11px] text-ink-500">Real screenshot with demo data. The app interface is in Arabic; AI outputs can be in English.</p>
          </div></Tilt>
        </div>
      </section>

      <section id="try" className="mx-auto max-w-4xl scroll-mt-20 px-4 pt-16">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 inline-flex rounded-full border border-gold-700/60 bg-gold-500/5 px-3 py-1 text-xs text-gold-300">Free, no sign-up</div>
          <h2 className="text-3xl font-bold">Try it: analyze a competitor&apos;s ads in 15 seconds</h2>
          <p className="mt-3 text-ink-400">Paste their ad texts and see their offers, weak spots and an ad idea to counter them.</p>
        </div>
        <FreeTool lang="en" />
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20">
        <Reveal><h2 className="text-center text-3xl font-bold">Everything you need to get ahead</h2></Reveal>
        <Reveal className="mt-12"><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card group hover:-translate-y-1">
              <Icon className="h-6 w-6 text-gold-400 transition duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_10px_rgba(212,175,55,.7)]" />
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-ink-300">{text}</p>
            </div>
          ))}
        </div></Reveal>
      </section>

      <section id="pricing" className="border-y border-ink-800 bg-ink-900/50">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <Reveal><h2 className="text-center text-3xl font-bold">Simple monthly pricing</h2></Reveal>
          <p className="mt-3 text-center text-sm text-ink-400">Start with a {TRIAL_DAYS}-day free trial with every feature, then pick a plan.</p>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {PAID_PLANS.map((id) => {
              const p = PLANS[id];
              const en = PLAN_EN[id];
              const featured = id === "pro";
              return (
                <div key={id} className={`relative flex flex-col rounded-2xl border p-6 ${featured ? "glow-border border-gold-500 bg-gold-500/5" : "border-ink-700 bg-ink-850 transition hover:-translate-y-1 hover:border-gold-700"}`}>
                  {featured ? <span className="absolute -top-3 left-6 rounded-full bg-gold-500 px-3 py-0.5 text-xs font-bold text-black">Most popular</span> : null}
                  <div className="text-sm text-ink-400">{en.tagline}</div>
                  <h3 className="mt-1 text-xl font-bold">{en.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1"><span className="text-4xl font-black text-gold-400">${p.priceUsd}</span><span className="text-sm text-ink-400">/ month</span></div>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {en.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />{f}</li>)}
                  </ul>
                  <Link href="/en/signup" className={`mt-6 ${featured ? "btn-gold" : "btn-ghost"}`}>Start free</Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-20">
        <div className="flex flex-col gap-5 rounded-3xl border border-gold-700/50 p-8 sm:flex-row">
          <ShieldCheck className="h-10 w-10 shrink-0 text-gold-400" />
          <div>
            <h2 className="text-2xl font-bold">Honest numbers</h2>
            <p className="mt-3 leading-8 text-ink-300">
              No fake metrics. Every ad comes from the public Meta Ad Library, every budget estimate is a range with a confidence level and method, inferred audiences are labelled as inferences, and the AI never invents offers for your business.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-20">
        <Reveal><h2 className="text-center text-3xl font-bold">FAQ</h2></Reveal>
        <div className="mt-10 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-xl border border-ink-700 bg-ink-850 p-5">
              <summary className="cursor-pointer list-none font-semibold group-open:text-gold-400">{f.q}</summary>
              <p className="mt-3 text-sm leading-7 text-ink-300">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="border-t border-ink-800">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center">
          <h2 className="text-3xl font-black sm:text-4xl">Your competitor is advertising right now. <span className="gold-text">What are you waiting for?</span></h2>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/en/signup" className="btn-gold px-8 py-3 text-base">Start your free trial</Link>
            <InstallApp />
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-800">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-500 sm:flex-row">
          <div>© {new Date().getFullYear()} Asad Advertising &amp; Digital Marketing</div>
          <div className="flex gap-4"><Link href="/privacy" className="hover:text-gold-400">Privacy (AR)</Link><Link href="/terms" className="hover:text-gold-400">Terms (AR)</Link></div>
          <div>Data from the public Meta Ad Library. Not affiliated with Meta.</div>
        </div>
      </footer>
    </div>
  );
}
