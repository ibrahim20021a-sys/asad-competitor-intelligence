import type { Metadata } from "next";
import { Check, MessageCircle } from "lucide-react";
import { Badge, Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getUsage } from "@/lib/usage";
import { getSettings } from "@/lib/settings";
import { PAID_PLANS, PLANS, STATE_LABELS, daysLeft, orgState, planOf } from "@/lib/plans";
import { fmtDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "الاشتراك" };

const STATE_TONE = { active_paid: "green", trialing: "gold", expired: "red", suspended: "red" } as const;

function Meter({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="text-ink-300">{label}</span>
        <span className={pct >= 90 ? "text-red-400" : "text-ink-100"}>
          {used} / {max}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-800">
        <div className={`h-full rounded-full ${pct >= 90 ? "bg-red-500" : "bg-gold-500"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default async function SubscriptionPage() {
  const user = await requireUser();
  const org = user.org!;
  const [usage, settings] = await Promise.all([
    getUsage(org.id),
    getSettings(["billing_whatsapp", "billing_instructions"]),
  ]);
  const plan = planOf(org);
  const state = orgState(org);
  const left = daysLeft(org);
  const end = state === "active_paid" ? org.paid_until : state === "trialing" ? org.trial_ends_at : null;
  const wa = (settings.billing_whatsapp ?? "").replace(/\D/g, "");

  const waLink = (planName?: string) => {
    const msg = planName
      ? `مرحباً، أريد الاشتراك بباقة «${planName}» في اصعد CI.\nمساحة العمل: ${org.name}\nالبريد: ${user.email ?? ""}`
      : `مرحباً، عندي سؤال عن اشتراك اصعد CI.\nمساحة العمل: ${org.name}`;
    return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : null;
  };

  return (
    <div className="space-y-6">
      <PageHeader title="الاشتراك" subtitle="باقتك الحالية واستهلاكك وطريقة التجديد أو الترقية." />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="باقتك الحالية">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold">{plan.name}</span>
            <Badge tone={STATE_TONE[state]}>{STATE_LABELS[state]}</Badge>
          </div>
          <div className="mt-3 text-sm text-ink-300">
            {end ? (
              <>
                {state === "trialing" ? "تنتهي التجربة" : "ينتهي الاشتراك"}: {fmtDateTime(end)}
                {left !== null ? <> — باقي <b className="text-gold-400">{left}</b> يوم</> : null}
              </>
            ) : state === "suspended" ? (
              "مساحة العمل موقوفة. تواصل معنا لإعادة التفعيل."
            ) : (
              "انتهت الصلاحية. بياناتك محفوظة؛ فعّل باقة لتكمل الإضافة والتحليل."
            )}
          </div>
        </Card>

        <Card title="الاستهلاك">
          <div className="space-y-4">
            <Meter label="المنافسون" used={usage.competitors} max={plan.competitors} />
            <Meter label="رصيد الذكاء الاصطناعي هذا الشهر" used={usage.aiAnalysesThisMonth} max={plan.aiAnalysesPerMonth} />
            <Meter label="أعضاء الفريق" used={usage.members} max={plan.members} />
          </div>
          <p className="mt-3 text-xs text-ink-500">رصيد الذكاء الاصطناعي يشمل التحليلات وأعمال الستوديو ورسائل المساعد الذكي، ويتجدد أول كل شهر. تقديرات الميزانية لا تُحسب ضمنه.</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {PAID_PLANS.map((id) => {
          const p = PLANS[id];
          const current = org.plan === id && state === "active_paid";
          const link = waLink(p.name);
          return (
            <div key={id} className={`flex flex-col rounded-2xl border p-6 ${id === "pro" ? "border-gold-500 bg-gold-500/5" : "border-ink-700 bg-ink-850"}`}>
              <div className="text-sm text-ink-400">{p.tagline}</div>
              <h3 className="mt-1 text-xl font-bold">{p.name}</h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-black text-gold-400">{p.priceUsd}$</span>
                <span className="text-sm text-ink-400">/ شهرياً</span>
              </div>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />{f}</li>
                ))}
              </ul>
              {current ? (
                <div className="mt-5 rounded-lg border border-gold-700 py-2 text-center text-sm text-gold-400">باقتك الحالية</div>
              ) : link ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className={`mt-5 ${id === "pro" ? "btn-gold" : "btn-ghost"}`}>
                  <MessageCircle className="h-4 w-4" /> اطلب هذه الباقة
                </a>
              ) : null}
            </div>
          );
        })}
      </div>

      <Card title="طريقة الدفع">
        <div className="space-y-3 text-sm leading-7 text-ink-300">
          {settings.billing_instructions ? (
            <p className="whitespace-pre-line">{settings.billing_instructions}</p>
          ) : (
            <p>الدفع بالدينار العراقي بسعر صرف اليوم عبر زين كاش أو تحويل مصرفي. اطلب الباقة عبر واتساب وسنرسل لك التفاصيل.</p>
          )}
          <p>بعد الدفع أرسل صورة الإيصال على واتساب، ونفعّل باقتك خلال ساعات. الاشتراك شهري بدون التزام.</p>
          {waLink() ? (
            <a href={waLink()!} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-flex">
              <MessageCircle className="h-4 w-4" /> تواصل معنا على واتساب
            </a>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
