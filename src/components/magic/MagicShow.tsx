"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, Sparkles, Wand2 } from "lucide-react";

/* ============================================================
   خدعة الكروت (خدعة الأميرة): 6 كروت، تختار واحد بذهنك،
   وبعد «السحر» نعرض 5 كروت ثانية — كلها مختلفة — فيبين إن كارتك اختفى.
   ============================================================ */

type Card = { rank: "K" | "Q" | "J"; suit: "♠" | "♥" | "♦" | "♣" };
const FIRST: Card[] = [
  { rank: "K", suit: "♠" }, { rank: "Q", suit: "♥" }, { rank: "J", suit: "♣" },
  { rank: "K", suit: "♦" }, { rank: "Q", suit: "♠" }, { rank: "J", suit: "♥" },
];
// نفس الرُتب والألوان تقريباً، لكن ولا كارت منها موجود بالمجموعة الأولى
const SECOND: Card[] = [
  { rank: "K", suit: "♣" }, { rank: "Q", suit: "♦" }, { rank: "J", suit: "♠" },
  { rank: "K", suit: "♥" }, { rank: "Q", suit: "♣" },
];
const RANK_AR: Record<Card["rank"], string> = { K: "الملك", Q: "الملكة", J: "الولد" };
const red = (c: Card) => c.suit === "♥" || c.suit === "♦";

function PlayingCard({ card, faceDown, delay = 0, className = "" }: { card: Card; faceDown?: boolean; delay?: number; className?: string }) {
  return (
    <div className={`magic-card ${faceDown ? "is-down" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      <div className="magic-card-inner">
        <div className={`magic-face ${red(card) ? "text-red-500" : "text-ink-950"}`}>
          <div className="absolute right-2 top-1.5 text-left text-lg font-black leading-none">
            {card.rank}
            <div className="text-base">{card.suit}</div>
          </div>
          <div className="text-5xl drop-shadow-sm sm:text-6xl">{card.suit}</div>
          <div className="mt-1 text-[11px] font-bold text-ink-500">{RANK_AR[card.rank]}</div>
          <div className="absolute bottom-1.5 left-2 rotate-180 text-left text-lg font-black leading-none">
            {card.rank}
            <div className="text-base">{card.suit}</div>
          </div>
        </div>
        <div className="magic-back">
          <div className="grid h-full w-full place-items-center rounded-lg border border-gold-500/40 bg-[repeating-linear-gradient(45deg,rgba(212,175,55,.12)_0_6px,transparent_6px_12px)]">
            <span className="text-2xl font-black text-gold-400">ص</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Sparks({ burst }: { burst: number }) {
  if (!burst) return null;
  return (
    <div key={burst} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      {Array.from({ length: 26 }).map((_, i) => {
        const angle = (i / 26) * Math.PI * 2;
        const dist = 120 + (i % 5) * 28;
        return (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
            style={{
              background: i % 3 === 0 ? "#fff3c4" : i % 3 === 1 ? "#d4af37" : "#f87171",
              boxShadow: "0 0 10px 2px rgba(243,220,143,.8)",
              ["--tx" as string]: `${Math.cos(angle) * dist}px`,
              ["--ty" as string]: `${Math.sin(angle) * dist}px`,
              animation: `magic-spark 1.1s cubic-bezier(.15,.8,.3,1) ${(i % 6) * 20}ms both`,
            }}
          />
        );
      })}
    </div>
  );
}

type Phase = "pick" | "shuffle" | "focus" | "reveal" | "secret";

function CardTrick() {
  const [phase, setPhase] = useState<Phase>("pick");
  const [burst, setBurst] = useState(0);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function start() {
    setPhase("shuffle");
    later(() => setPhase("focus"), 1900);
    later(() => {
      setPhase("reveal");
      setBurst((b) => b + 1);
    }, 3900);
  }
  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPhase("pick");
  }

  const showing = phase === "reveal" || phase === "secret" ? SECOND : FIRST;
  const down = phase === "shuffle" || phase === "focus";

  return (
    <div className="relative">
      <div className="mb-6 min-h-16 text-center">
        {phase === "pick" ? (
          <>
            <div className="text-xl font-bold">اختار كارت واحد <span className="gold-text">بذهنك</span> وتذكّره زين 🧠</div>
            <p className="mt-1 text-sm text-ink-400">لا تضغط عليه، ولا تكلّي شنو هو. بس ركّز عليه…</p>
          </>
        ) : phase === "shuffle" ? (
          <div className="text-xl font-bold">🪄 ديخلط الكروت…</div>
        ) : phase === "focus" ? (
          <div className="text-xl font-bold">ركّز على كارتك… <span className="gold-text">ديقرأ أفكارك</span> 🔮</div>
        ) : (
          <>
            <div className="animate-enter text-2xl font-black">
              🎩 <span className="gold-text">كارتك اختفى!</span>
            </div>
            <p className="mt-1 text-sm text-ink-400">دوّر عليه… شلّته من بين الكروت 😏</p>
          </>
        )}
      </div>

      <div className="relative mx-auto flex min-h-[170px] max-w-3xl flex-wrap items-center justify-center gap-3 sm:min-h-[200px] sm:gap-4">
        <Sparks burst={burst} />
        {showing.map((c, i) => (
          <PlayingCard
            key={`${phase === "reveal" || phase === "secret" ? "b" : "a"}-${i}`}
            card={c}
            faceDown={down}
            delay={i * 70}
            className={phase === "shuffle" ? "magic-shuffle" : phase === "focus" ? "magic-hover" : phase === "reveal" ? "magic-deal" : ""}
          />
        ))}
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {phase === "pick" ? (
          <button type="button" onClick={start} className="btn-gold px-6 py-3 text-base">
            <Wand2 className="h-5 w-5" /> تذكّرته… سوّي السحر!
          </button>
        ) : phase === "reveal" ? (
          <>
            <button type="button" onClick={() => setPhase("secret")} className="btn-gold px-5 py-2.5">شلون عرفت؟! 😳</button>
            <button type="button" onClick={reset} className="btn-ghost px-5 py-2.5"><RotateCcw className="h-4 w-4" /> مرة ثانية</button>
          </>
        ) : phase === "secret" ? (
          <div className="animate-enter max-w-lg rounded-2xl border border-gold-700/60 bg-gold-500/5 p-5 text-center">
            <p className="leading-8">
              الساحر ما يكشف أسراره 😉<br />
              بس <b className="text-gold-400">اصعد CI</b> يكشفلك أسرار منافسيك: عروضهم، إعلاناتهم، والفرص اللي ضيّعوها.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link href="/signup" className="btn-gold">جرّب مجاناً ✨</Link>
              <button type="button" onClick={reset} className="btn-ghost"><RotateCcw className="h-4 w-4" /> العبها مرة ثانية</button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ============================================================
   كرة الكريستال: اختار رقم من رقمين، اطرح منه رقميه، ودوّر رمزك.
   (كل نتيجة تطلع من مضاعفات 9 — فكلها تاخذ نفس الرمز بكل جولة)
   ============================================================ */
const SYMBOLS = ["⭐", "🔥", "💎", "🌙", "⚡", "🍀", "🎯", "👑", "🚀", "🎈", "🧿", "🌹", "🦋", "🍉", "🎵", "⚽", "🐪", "☕"];

function buildBoard(): { magic: string; cells: string[] } {
  const pick = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
  const magic = pick();
  const cells = Array.from({ length: 100 }, (_, n) => {
    if (n % 9 === 0 && n > 0 && n < 90) return magic;
    let s = pick();
    while (s === magic) s = pick();
    return s;
  });
  return { magic, cells };
}

function CrystalBall() {
  const [board, setBoard] = useState<{ magic: string; cells: string[] } | null>(null);
  const [step, setStep] = useState<"intro" | "board" | "gazing" | "done">("intro");
  const [burst, setBurst] = useState(0);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const begin = useCallback(() => {
    setBoard(buildBoard());
    setStep("board");
  }, []);
  function gaze() {
    setStep("gazing");
    timer.current = window.setTimeout(() => {
      setStep("done");
      setBurst((b) => b + 1);
    }, 2200);
  }

  return (
    <div className="relative">
      {step === "intro" ? (
        <div className="mx-auto max-w-xl text-center">
          <div className="text-xl font-bold">🔮 كرة الكريستال تقرأ رقمك</div>
          <ol className="mt-4 space-y-2 text-right text-sm leading-7 text-ink-300">
            <li>١. فكّر برقم من رقمين (مثلاً <b className="text-ink-100">47</b>).</li>
            <li>٢. اجمع رقميه (4 + 7 = 11).</li>
            <li>٣. اطرح الناتج من رقمك الأصلي (47 − 11 = <b className="text-ink-100">36</b>).</li>
            <li>٤. دوّر الرمز اللي جنب نتيجتك بالجدول، وتذكّره… والكرة راح تعرفه!</li>
          </ol>
          <button type="button" onClick={begin} className="btn-gold mt-6 px-6 py-3 text-base"><Sparkles className="h-5 w-5" /> جاهز، طلّع الجدول</button>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_auto]">
          <div className={`grid grid-cols-10 gap-1 text-center text-[11px] transition duration-500 sm:gap-1.5 sm:text-xs ${step === "gazing" || step === "done" ? "opacity-30 blur-[1px]" : ""}`} dir="ltr">
            {board!.cells.slice(10, 100).map((s, i) => (
              <div key={i} className="rounded-md border border-ink-800 bg-ink-900/80 px-0.5 py-1">
                <div className="text-ink-500">{i + 10}</div>
                <div className="text-base leading-tight sm:text-lg">{s}</div>
              </div>
            ))}
          </div>
          <div className="relative flex flex-col items-center gap-4 lg:w-64">
            <Sparks burst={burst} />
            <div className={`crystal-ball ${step === "gazing" ? "is-gazing" : ""}`}>
              <span className={`text-6xl transition-all duration-700 ${step === "done" ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>{board!.magic}</span>
            </div>
            {step === "board" ? (
              <button type="button" onClick={gaze} className="btn-gold px-5 py-2.5">لقيت رمزي 👁️ اقرأه!</button>
            ) : step === "gazing" ? (
              <div className="text-sm text-gold-300">الكرة دتشوف… 🌫️</div>
            ) : (
              <>
                <div className="animate-enter text-center text-lg font-black">هذا رمزك؟! <span className="gold-text">صح؟</span> 😎</div>
                <div className="flex gap-2">
                  <button type="button" onClick={begin} className="btn-ghost px-4 py-2"><RotateCcw className="h-4 w-4" /> جولة ثانية</button>
                  <Link href="/signup" className="btn-gold px-4 py-2">جرّب اصعد CI</Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function MagicShow({ compact = false }: { compact?: boolean }) {
  const [tab, setTab] = useState<"cards" | "ball">("cards");
  return (
    <div className={`relative overflow-hidden rounded-3xl border border-gold-700/50 bg-ink-900/70 ${compact ? "p-4 sm:p-6" : "p-5 sm:p-10"}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="relative mb-8 flex justify-center">
        <div className="inline-flex rounded-xl border border-ink-700 bg-ink-950/60 p-1 text-sm" role="tablist" aria-label="العاب الساحر">
          {([["cards", "🃏 خدعة الكروت"], ["ball", "🔮 كرة الكريستال"]] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} type="button" onClick={() => setTab(id)}
              className={`rounded-lg px-4 py-2 transition ${tab === id ? "bg-gold-500 font-bold text-black shadow-[0_0_20px_-4px_rgba(212,175,55,.8)]" : "text-ink-300 hover:text-ink-100"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative">{tab === "cards" ? <CardTrick /> : <CrystalBall />}</div>
    </div>
  );
}
