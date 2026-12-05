"use client";

import { Download } from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import type { CalendarResult, CopyResult, ImagePlan, VideoResult } from "@/lib/ai/studio";

function Box({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-ink-700 bg-ink-900/60 p-4 ${className}`}>{children}</div>;
}

function Label({ children, copy }: { children: React.ReactNode; copy?: string }) {
  return (
    <div className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-gold-400">
      <span>{children}</span>
      {copy ? <CopyButton text={copy} /> : null}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1 text-sm leading-7 text-ink-300">
      {items.map((t) => (
        <li key={t} className="mr-4 list-disc">{t}</li>
      ))}
    </ul>
  );
}

export function CopyView({ data }: { data: CopyResult }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        {data.variants.map((v, i) => {
          const all = [v.headline, v.primary_text, v.description, v.cta, v.hashtags.join(" ")].filter(Boolean).join("\n\n");
          return (
            <Box key={i}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="rounded-full bg-gold-500/10 px-2.5 py-0.5 text-xs text-gold-300">
                  {i + 1}. {v.angle || "نسخة"}
                </span>
                <CopyButton text={all} />
              </div>
              {v.headline ? <div className="text-lg font-bold">{v.headline}</div> : null}
              <p className="mt-2 whitespace-pre-line leading-8 text-ink-100">{v.primary_text}</p>
              {v.description ? <p className="mt-2 text-sm text-ink-400">{v.description}</p> : null}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {v.cta ? <span className="rounded-md bg-gold-500 px-3 py-1 text-sm font-bold text-black">{v.cta}</span> : null}
                {v.hashtags.map((h) => (
                  <span key={h} className="text-xs text-sky-400" dir="auto">{h}</span>
                ))}
              </div>
            </Box>
          );
        })}
      </div>
      {data.tips.length ? (
        <Box>
          <Label>نصائح</Label>
          <Bullets items={data.tips} />
        </Box>
      ) : null}
    </div>
  );
}

export function VideoView({ data }: { data: VideoResult }) {
  const script = data.scenes
    .map((s) => `[${s.seconds}] ${s.visual}\n🎙️ ${s.voiceover}${s.on_screen_text ? `\n📝 ${s.on_screen_text}` : ""}`)
    .join("\n\n");
  return (
    <div className="space-y-4">
      <Box>
        <div className="text-lg font-bold">{data.title}</div>
        <div className="mt-2 rounded-lg border border-gold-700/50 bg-gold-500/5 p-3">
          <Label copy={data.hook}>الخطّاف (أول 3 ثواني)</Label>
          <p className="leading-8">{data.hook}</p>
        </div>
      </Box>
      <Box>
        <Label copy={script}>المشاهد</Label>
        <ol className="space-y-3">
          {data.scenes.map((s, i) => (
            <li key={i} className="grid gap-2 rounded-lg border border-ink-800 p-3 sm:grid-cols-[4.5rem_1fr]">
              <span className="font-mono text-sm text-gold-400" dir="ltr">{s.seconds}</span>
              <div className="space-y-1.5 text-sm leading-7">
                <div><span className="text-ink-500">🎬 الصورة: </span>{s.visual}</div>
                <div><span className="text-ink-500">🎙️ الكلام: </span>{s.voiceover}</div>
                {s.on_screen_text ? (
                  <div><span className="text-ink-500">📝 على الشاشة: </span><b>{s.on_screen_text}</b></div>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </Box>
      <div className="grid gap-4 md:grid-cols-2">
        {data.cta ? (
          <Box><Label copy={data.cta}>الدعوة للفعل</Label><p className="text-sm leading-7">{data.cta}</p></Box>
        ) : null}
        {data.music ? (
          <Box><Label>الموسيقى</Label><p className="text-sm leading-7">{data.music}</p></Box>
        ) : null}
        {data.caption ? (
          <Box className="md:col-span-2">
            <Label copy={data.caption}>كابشن المنشور</Label>
            <p className="whitespace-pre-line text-sm leading-7">{data.caption}</p>
          </Box>
        ) : null}
      </div>
      {data.filming_tips.length ? (
        <Box><Label>نصائح التصوير</Label><Bullets items={data.filming_tips} /></Box>
      ) : null}
    </div>
  );
}

export function ImageView({ data }: { data: ImagePlan & { image_url?: string; aspect?: string } }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        {data.image_url ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.image_url} alt="صورة إعلان مولّدة بالذكاء الاصطناعي" className="w-full rounded-xl border border-ink-700" />
            <a href={data.image_url} download target="_blank" rel="noopener noreferrer" className="btn-ghost mt-3 w-full">
              <Download className="h-4 w-4" /> تنزيل الصورة
            </a>
          </>
        ) : null}
        <p className="mt-2 text-xs text-ink-500">صورة مولّدة بالذكاء الاصطناعي. راجعها قبل النشر.</p>
      </div>
      <div className="space-y-4">
        <Box>
          <Label copy={[data.overlay_headline, data.overlay_sub].filter(Boolean).join("\n")}>النص المقترح فوق الصورة</Label>
          <p className="text-lg font-bold">{data.overlay_headline}</p>
          {data.overlay_sub ? <p className="mt-1 text-sm text-ink-300">{data.overlay_sub}</p> : null}
          <p className="mt-3 text-xs text-ink-500">
            نماذج الصور ما تكتب العربي بشكل صحيح، فتركنا مساحة فاضية. أضف النص بتطبيق تصميم مثل Canva.
          </p>
        </Box>
        {data.caption ? (
          <Box>
            <Label copy={data.caption}>كابشن المنشور</Label>
            <p className="whitespace-pre-line text-sm leading-7">{data.caption}</p>
          </Box>
        ) : null}
      </div>
    </div>
  );
}

export function CalendarView({ data }: { data: CalendarResult }) {
  return (
    <div className="space-y-4">
      {data.theme ? <Box><Label>فكرة الشهر</Label><p className="leading-8">{data.theme}</p></Box> : null}
      {data.weeks.map((w) => (
        <Box key={w.week}>
          <div className="mb-3 flex flex-wrap items-baseline gap-2">
            <span className="font-bold">الأسبوع {w.week}</span>
            {w.focus ? <span className="text-sm text-ink-400">— {w.focus}</span> : null}
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {w.posts.map((p, i) => (
              <div key={i} className="rounded-lg border border-ink-800 p-3">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink-300">{p.day}</span>
                  <span className="rounded-full bg-gold-500/10 px-2 py-0.5 text-gold-300">{p.format}</span>
                </div>
                <div className="text-sm font-semibold">{p.idea}</div>
                {p.caption ? (
                  <div className="mt-2">
                    <p className="whitespace-pre-line text-sm leading-7 text-ink-300">{p.caption}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {p.hashtags.map((h) => (
                        <span key={h} className="text-[11px] text-sky-400" dir="auto">{h}</span>
                      ))}
                      <CopyButton text={[p.caption, p.hashtags.join(" ")].filter(Boolean).join("\n\n")} />
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Box>
      ))}
      {data.notes.length ? <Box><Label>ملاحظات</Label><Bullets items={data.notes} /></Box> : null}
    </div>
  );
}
