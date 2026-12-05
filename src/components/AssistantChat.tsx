"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, Send, User } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";

interface Msg {
  role: "user" | "assistant";
  content: string;
}

const STARTERS = [
  "شنو أقوى عرض ديستخدمه منافسيني هسه؟",
  "منو أنشط منافس هذا الأسبوع؟",
  "شنو الثغرات اللي أكدر أستغلها ضدهم؟",
  "اقترح عليّ 3 أفكار إعلانات تتميّز عنهم",
];

/** عرض نص بسيط آمن: أسطر، ونقاط تبدأ بـ "- "، و**تغميق** — بدون HTML خام. */
function RichText({ text }: { text: string }) {
  const lines = text.split("\n");
  const bold = (line: string, key: number) =>
    line.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? <b key={`${key}-${i}`}>{part.slice(2, -2)}</b> : <span key={`${key}-${i}`}>{part}</span>,
    );
  return (
    <div className="space-y-1.5 leading-8">
      {lines.map((l, i) => {
        const t = l.trim();
        if (!t) return <div key={i} className="h-1" />;
        if (/^[-•*]\s+/.test(t)) return <div key={i} className="mr-4 flex gap-2"><span className="text-gold-500">•</span><span>{bold(t.replace(/^[-•*]\s+/, ""), i)}</span></div>;
        if (/^#{1,3}\s+/.test(t)) return <div key={i} className="font-bold text-gold-300">{bold(t.replace(/^#{1,3}\s+/, ""), i)}</div>;
        return <p key={i}>{bold(t, i)}</p>;
      })}
    </div>
  );
}

export function AssistantChat({ competitors, hasData }: { competitors: { id: string; name: string }[]; hasData: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [followups, setFollowups] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [focus, setFocus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ msg: string; upgrade?: boolean } | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, loading]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    const next: Msg[] = [...msgs, { role: "user", content: q.slice(0, 2000) }];
    setMsgs(next);
    setInput("");
    setFollowups([]);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-12), competitorId: focus || null }),
      });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError({ msg: b.error ?? "تعذّر الرد، حاول مرة ثانية", upgrade: b.code === "plan_limit" || b.code === "subscription_required" });
        setMsgs(msgs); // نرجّع الرسالة للمربع حتى يعيد إرسالها
        setInput(q);
      } else {
        setMsgs([...next, { role: "assistant", content: b.answer }]);
        setFollowups(b.followups ?? []);
      }
    } catch {
      setError({ msg: "تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية." });
      setMsgs(msgs);
      setInput(q);
    }
    setLoading(false);
  }

  return (
    <div className="flex min-h-[70vh] flex-col rounded-2xl border border-ink-700 bg-ink-900/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-800 p-3">
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="focus" className="text-ink-400">ركّز على:</label>
          <select id="focus" className="input w-auto py-1.5 text-sm" value={focus} onChange={(e) => setFocus(e.target.value)}>
            <option value="">كل المنافسين</option>
            {competitors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {msgs.length ? (
          <button type="button" onClick={() => { setMsgs([]); setFollowups([]); setError(null); }} className="btn-ghost px-3 py-1.5 text-sm">
            <RotateCcw className="h-4 w-4" /> محادثة جديدة
          </button>
        ) : null}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite">
        {!msgs.length ? (
          <div className="mx-auto max-w-xl py-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gold-500/10"><Bot className="h-7 w-7 text-gold-400" /></div>
            <h2 className="mt-4 text-xl font-bold">اسألني عن منافسيك</h2>
            <p className="mt-2 text-sm leading-7 text-ink-400">
              أجاوبك من الإعلانات والتحليلات المحفوظة بحسابك، وأكلّك إذا البيانات ما تكفي.
            </p>
            {!hasData ? (
              <p className="mt-3 rounded-lg bg-gold-500/5 p-3 text-sm text-gold-300">
                ما عندك منافسين أو إعلانات بعد. <Link href="/competitors/new" className="underline">أضف أول منافس</Link> حتى تطلع إجابات دقيقة.
              </p>
            ) : null}
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {STARTERS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-xl border border-ink-700 p-3 text-right text-sm hover:border-gold-600 hover:bg-gold-500/5">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {msgs.map((m, i) => (
          <div key={i} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-ink-700" : "bg-gold-500 text-black"}`}>
              {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-ink-800" : "border border-ink-700 bg-ink-850"}`}>
              {m.role === "assistant" ? (
                <>
                  <RichText text={m.content} />
                  <div className="mt-2 flex justify-end"><CopyButton text={m.content} /></div>
                </>
              ) : (
                <p className="whitespace-pre-line leading-7">{m.content}</p>
              )}
            </div>
          </div>
        ))}

        {loading ? (
          <div className="flex gap-3">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-gold-500 text-black"><Bot className="h-4 w-4" /></div>
            <div className="rounded-2xl border border-ink-700 bg-ink-850 px-4 py-3 text-sm text-ink-400">ديفكّر ويراجع بياناتك…</div>
          </div>
        ) : null}

        {followups.length && !loading ? (
          <div className="flex flex-wrap gap-2 pr-11">
            {followups.map((f) => (
              <button key={f} type="button" onClick={() => send(f)} className="rounded-full border border-gold-700/60 px-3 py-1 text-xs text-gold-300 hover:bg-gold-500/10">
                {f}
              </button>
            ))}
          </div>
        ) : null}
        <div ref={end} />
      </div>

      {error ? (
        <div role="alert" className="mx-3 mb-2 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">
          {error.msg} {error.upgrade ? <Link href="/subscription" className="font-semibold underline">الاشتراك</Link> : null}
        </div>
      ) : null}

      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex items-end gap-2 border-t border-ink-800 p-3"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          rows={1}
          maxLength={2000}
          placeholder="اكتب سؤالك… (Enter للإرسال)"
          aria-label="سؤالك"
          className="input max-h-40 min-h-11 flex-1 resize-none"
        />
        <button className="btn-gold h-11 px-4" disabled={loading || !input.trim()} aria-label="إرسال">
          <Send className="h-4 w-4" />
        </button>
      </form>
      <p className="px-3 pb-3 text-center text-[11px] text-ink-500">كل رسالة تنحسب من رصيد الذكاء الاصطناعي الشهري. المحادثة ما تنحفظ.</p>
    </div>
  );
}
