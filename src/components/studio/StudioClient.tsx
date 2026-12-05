"use client";

import Link from "next/link";
import { useState } from "react";
import { CalendarDays, Clapperboard, ImageIcon, Lock, PenLine, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { DIALECTS, PLATFORMS, TONES, TOOL_LABELS, type StudioTool } from "@/lib/ai/studio";
import type { CalendarResult, CopyResult, ImagePlan, VideoResult } from "@/lib/ai/studio";
import { CalendarView, CopyView, ImageView, VideoView } from "./StudioViews";

export interface StudioItem {
  id: string;
  tool: StudioTool;
  title: string;
  input: { brief?: Partial<BriefState>; options?: Record<string, unknown>; competitorId?: string | null };
  output: unknown;
  created_at: string;
  client_id: string | null;
}

interface BriefState {
  business: string;
  product: string;
  offer: string;
  audience: string;
  dialect: (typeof DIALECTS)[number];
  tone: (typeof TONES)[number];
  platform: (typeof PLATFORMS)[number];
  notes: string;
}

const EMPTY: BriefState = {
  business: "",
  product: "",
  offer: "",
  audience: "",
  dialect: "عراقية",
  tone: "ودّي",
  platform: "فيسبوك وإنستغرام",
  notes: "",
};

const TOOLS: { id: StudioTool; icon: typeof PenLine; desc: string }[] = [
  { id: "copy", icon: PenLine, desc: "نسخ إعلانية جاهزة بعدة زوايا" },
  { id: "video", icon: Clapperboard, desc: "سيناريو مقطع قصير مشهد بمشهد" },
  { id: "image", icon: ImageIcon, desc: "صورة إعلانية من وصفك" },
  { id: "calendar", icon: CalendarDays, desc: "خطة منشورات لشهر كامل" },
];

function nextMonths(n: number): { value: string; label: string }[] {
  const names = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const out: { value: string; label: string }[] = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1));
    out.push({ value: x.toISOString().slice(0, 7), label: `${names[x.getUTCMonth()]} ${x.getUTCFullYear()}` });
  }
  return out;
}

export function StudioClient(props: {
  canEdit: boolean;
  canImages: boolean;
  imagesReady: boolean;
  canClients: boolean;
  competitors: { id: string; name: string }[];
  clients: { id: string; name: string; industry: string | null; brief: string | null }[];
  initialItems: StudioItem[];
  usage: { used: number; max: number };
}) {
  const [tool, setTool] = useState<StudioTool>("copy");
  const [brief, setBrief] = useState<BriefState>(EMPTY);
  const [competitorId, setCompetitorId] = useState("");
  const [clientId, setClientId] = useState("");
  const [variants, setVariants] = useState(4);
  const [duration, setDuration] = useState(30);
  const [aspect, setAspect] = useState<"1:1" | "4:5" | "9:16" | "16:9">("1:1");
  const [style, setStyle] = useState("");
  const months = nextMonths(3);
  const [month, setMonth] = useState(months[0].value);
  const [perWeek, setPerWeek] = useState(3);

  const [items, setItems] = useState<StudioItem[]>(props.initialItems);
  const [current, setCurrent] = useState<StudioItem | null>(props.initialItems[0] ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ msg: string; upgrade?: boolean } | null>(null);
  const [used, setUsed] = useState(props.usage.used);

  const set = <K extends keyof BriefState>(k: K, v: BriefState[K]) => setBrief((b) => ({ ...b, [k]: v }));
  const locked = tool === "image" && !props.canImages;
  const soon = tool === "image" && props.canImages && !props.imagesReady;

  function pickClient(id: string) {
    setClientId(id);
    const c = props.clients.find((x) => x.id === id);
    if (c) setBrief((b) => ({ ...b, business: c.name, product: b.product || [c.industry, c.brief].filter(Boolean).join(" — ").slice(0, 800) }));
  }

  function reuse(it: StudioItem) {
    if (it.input.brief) setBrief({ ...EMPTY, ...it.input.brief } as BriefState);
    setTool(it.tool);
    setCompetitorId(it.input.competitorId ?? "");
    setClientId(it.client_id ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (locked || soon) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/studio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          tool,
          brief,
          options: { variants, duration, aspect, style, month, perWeek },
          competitorId: competitorId || null,
          clientId: clientId || null,
        }),
      });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError({ msg: b.error ?? "تعذّر التوليد، حاول مرة ثانية", upgrade: b.code === "plan_limit" || b.code === "feature_locked" || b.code === "subscription_required" });
      } else {
        setItems((list) => [b, ...list]);
        setCurrent(b);
        setUsed((u) => u + 1);
        setTimeout(() => document.getElementById("studio-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      }
    } catch {
      setError({ msg: "تعذّر الاتصال. تأكد من الإنترنت وحاول مرة ثانية." });
    }
    setLoading(false);
  }

  async function remove(it: StudioItem) {
    if (!confirm("تحذف هذا العمل؟")) return;
    const res = await fetch(`/api/studio/${it.id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((l) => l.filter((x) => x.id !== it.id));
      if (current?.id === it.id) setCurrent(null);
    } else {
      const b = await res.json().catch(() => ({}));
      alert(b.error ?? "تعذّر الحذف");
    }
  }

  const waitText: Record<StudioTool, string> = {
    copy: "ديكتب النسخ… (حوالي 15 ثانية)",
    video: "ديكتب السيناريو… (حوالي 20 ثانية)",
    image: "ديصمّم الصورة… (حوالي 30 ثانية)",
    calendar: "ديرتّب خطة الشهر… (حوالي 40 ثانية)",
  };

  return (
    <div className="space-y-6">
      {/* اختيار الأداة */}
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TOOLS.map(({ id, icon: Icon, desc }) => {
          const active = tool === id;
          const lockedTool = id === "image" && !props.canImages;
          const soonTool = id === "image" && props.canImages && !props.imagesReady;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTool(id)}
              className={`relative rounded-2xl border p-4 text-right transition-all duration-300 hover:-translate-y-1 ${active ? "glow-border border-gold-500 bg-gold-500/10 shadow-[0_10px_30px_-15px_rgba(212,175,55,.7)]" : "border-ink-700 bg-ink-850 hover:border-gold-700"}`}
            >
              {lockedTool ? <Lock className="absolute left-3 top-3 h-3.5 w-3.5 text-gold-400" /> : null}
              {soonTool ? <span className="absolute left-3 top-3 rounded-full bg-ink-700 px-2 py-0.5 text-[10px] text-ink-300">قريباً</span> : null}
              <Icon className={`h-6 w-6 ${active ? "text-gold-400" : "text-ink-400"}`} />
              <div className="mt-3 font-bold">{TOOL_LABELS[id]}</div>
              <div className="mt-1 text-xs leading-5 text-ink-400">{desc}</div>
            </button>
          );
        })}
      </div>

      {/* النموذج */}
      <form onSubmit={generate} className="card space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold text-gold-400">معلومات المشروع</div>
          <div className="text-xs text-ink-500">الرصيد هذا الشهر: {used} / {props.usage.max}</div>
        </div>

        {props.canClients && props.clients.length ? (
          <div>
            <label className="label" htmlFor="st-client">لعميل من عملائك؟ (اختياري — يعبّي البيانات)</label>
            <select id="st-client" className="input" value={clientId} onChange={(e) => pickClient(e.target.value)}>
              <option value="">— لمشروعي —</option>
              {props.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label" htmlFor="st-business">اسم المشروع *</label>
            <input id="st-business" className="input" required minLength={2} maxLength={120} value={brief.business} onChange={(e) => set("business", e.target.value)} placeholder="مثال: مطعم بيت الشاورما" />
          </div>
          <div>
            <label className="label" htmlFor="st-offer">العرض الحالي (اختياري)</label>
            <input id="st-offer" className="input" maxLength={300} value={brief.offer} onChange={(e) => set("offer", e.target.value)} placeholder="مثال: خصم 20% على الوجبات العائلية" />
          </div>
          <div className="md:col-span-2">
            <label className="label" htmlFor="st-product">شنو تبيع؟ أو شنو موضوع الإعلان؟ *</label>
            <textarea id="st-product" className="input min-h-20" required minLength={3} maxLength={800} value={brief.product} onChange={(e) => set("product", e.target.value)} placeholder="مثال: شاورما لحم ودجاج على الفحم، توصيل لكل بغداد، مفتوح لحد 2 بالليل" />
          </div>
          <div className="md:col-span-2">
            <label className="label" htmlFor="st-audience">لمن تستهدف؟ (اختياري)</label>
            <input id="st-audience" className="input" maxLength={300} value={brief.audience} onChange={(e) => set("audience", e.target.value)} placeholder="مثال: شباب وعوائل ببغداد، 18-40 سنة" />
          </div>
          <div>
            <label className="label" htmlFor="st-dialect">اللهجة</label>
            <select id="st-dialect" className="input" value={brief.dialect} onChange={(e) => set("dialect", e.target.value as BriefState["dialect"])}>
              {DIALECTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="st-tone">النبرة</label>
            <select id="st-tone" className="input" value={brief.tone} onChange={(e) => set("tone", e.target.value as BriefState["tone"])}>
              {TONES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          {tool !== "image" ? (
            <div>
              <label className="label" htmlFor="st-platform">المنصة</label>
              <select id="st-platform" className="input" value={brief.platform} onChange={(e) => set("platform", e.target.value as BriefState["platform"])}>
                {PLATFORMS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          ) : null}
          {(tool === "copy" || tool === "video") && props.competitors.length ? (
            <div>
              <label className="label" htmlFor="st-comp">تميّز عن منافس؟ (اختياري)</label>
              <select id="st-comp" className="input" value={competitorId} onChange={(e) => setCompetitorId(e.target.value)}>
                <option value="">— بدون —</option>
                {props.competitors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          ) : null}
        </div>

        {/* خيارات كل أداة */}
        <div className="grid gap-4 border-t border-ink-800 pt-5 md:grid-cols-2">
          {tool === "copy" ? (
            <div>
              <label className="label" htmlFor="st-var">عدد النسخ</label>
              <select id="st-var" className="input" value={variants} onChange={(e) => setVariants(Number(e.target.value))}>
                {[2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          ) : null}
          {tool === "video" ? (
            <div>
              <label className="label" htmlFor="st-dur">طول المقطع</label>
              <select id="st-dur" className="input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
                <option value={15}>15 ثانية</option>
                <option value={30}>30 ثانية</option>
                <option value={60}>60 ثانية</option>
              </select>
            </div>
          ) : null}
          {tool === "image" ? (
            <>
              <div>
                <label className="label" htmlFor="st-aspect">المقاس</label>
                <select id="st-aspect" className="input" value={aspect} onChange={(e) => setAspect(e.target.value as typeof aspect)}>
                  <option value="1:1">مربع 1:1 (منشور)</option>
                  <option value="4:5">طولي 4:5 (إنستغرام)</option>
                  <option value="9:16">ستوري وريلز 9:16</option>
                  <option value="16:9">عريض 16:9</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="st-style">الأسلوب (اختياري)</label>
                <input id="st-style" className="input" maxLength={200} value={style} onChange={(e) => setStyle(e.target.value)} placeholder="مثال: ألوان دافئة، تصوير طعام قريب، خلفية خشب" />
              </div>
            </>
          ) : null}
          {tool === "calendar" ? (
            <>
              <div>
                <label className="label" htmlFor="st-month">الشهر</label>
                <select id="st-month" className="input" value={month} onChange={(e) => setMonth(e.target.value)}>
                  {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="st-pw">منشورات بالأسبوع</label>
                <select id="st-pw" className="input" value={perWeek} onChange={(e) => setPerWeek(Number(e.target.value))}>
                  <option value={3}>3</option>
                  <option value={5}>5</option>
                  <option value={7}>7 (يومياً)</option>
                </select>
              </div>
            </>
          ) : null}
          <div className="md:col-span-2">
            <label className="label" htmlFor="st-notes">ملاحظات إضافية (اختياري)</label>
            <input id="st-notes" className="input" maxLength={500} value={brief.notes} onChange={(e) => set("notes", e.target.value)} placeholder="مثال: لا تستخدم إيموجي كثير، ركّز على السرعة" />
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-lg bg-red-950/50 p-3 text-sm text-red-300">
            {error.msg} {error.upgrade ? <Link href="/subscription" className="font-semibold underline">الاشتراك</Link> : null}
          </div>
        ) : null}

        {locked ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-gold-700/60 bg-gold-500/5 p-4 text-sm">
            <span>تصميم الصور متوفر من باقة «المحترفة».</span>
            <Link href="/subscription" className="btn-gold">رقّي باقتك</Link>
          </div>
        ) : soon ? (
          <div className="rounded-xl border border-dashed border-ink-600 p-4 text-center text-sm text-ink-300">
            تصميم الصور يتفعّل قريباً. جرّب هسه كاتب الإعلانات أو سيناريو الفيديو أو تقويم المحتوى.
          </div>
        ) : props.canEdit ? (
          <button className="btn-gold w-full py-3 text-base" disabled={loading}>
            <Sparkles className="h-4 w-4" /> {loading ? waitText[tool] : `ولّد — ${TOOL_LABELS[tool]}`}
          </button>
        ) : (
          <p className="text-sm text-ink-400">صلاحيتك «مشاهد» فقط؛ اطلب من مدير الفريق صلاحية «محلل» حتى تستخدم الستوديو.</p>
        )}
        <p className="text-center text-xs text-ink-500">المحتوى مولّد بالذكاء الاصطناعي: راجعه قبل النشر، وأي سعر أو عرض بين [قوسين] عبّيه بنفسك.</p>
      </form>

      {/* النتيجة */}
      {current ? (
        <div id="studio-result" className="scroll-mt-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{current.title}</h2>
            <button type="button" onClick={() => reuse(current)} className="btn-ghost px-3 py-1.5 text-sm">
              <RotateCcw className="h-4 w-4" /> ولّد نسخة ثانية بنفس البيانات
            </button>
          </div>
          {current.tool === "copy" ? <CopyView data={current.output as CopyResult} /> : null}
          {current.tool === "video" ? <VideoView data={current.output as VideoResult} /> : null}
          {current.tool === "image" ? <ImageView data={current.output as ImagePlan & { image_url?: string }} /> : null}
          {current.tool === "calendar" ? <CalendarView data={current.output as CalendarResult} /> : null}
        </div>
      ) : null}

      {/* السجل */}
      {items.length ? (
        <div className="card">
          <div className="mb-3 font-semibold text-gold-400">أعمالك السابقة</div>
          <ul className="divide-y divide-ink-800">
            {items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-2.5">
                <button type="button" onClick={() => { setCurrent(it); setTimeout(() => document.getElementById("studio-result")?.scrollIntoView({ behavior: "smooth" }), 30); }} className={`min-w-0 flex-1 truncate text-right text-sm hover:text-gold-400 ${current?.id === it.id ? "text-gold-400" : ""}`}>
                  {it.title}
                </button>
                <span className="shrink-0 text-xs text-ink-500">{new Date(it.created_at).toLocaleDateString("ar-IQ")}</span>
                {props.canEdit ? (
                  <button type="button" aria-label="حذف" onClick={() => remove(it)} className="shrink-0 rounded p-1 text-ink-500 hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
