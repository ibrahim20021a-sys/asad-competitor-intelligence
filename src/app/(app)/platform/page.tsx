import type { Metadata } from "next";
import { PlatformOrgActions } from "@/components/PlatformOrgActions";
import { Badge, Card, PageHeader, Stat } from "@/components/ui";
import { requirePlatformAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtDate, fmtNum } from "@/lib/format";
import { daysLeft, orgState, PLANS, planOf, startOfMonthIso, STATE_LABELS, type PlanId } from "@/lib/plans";
import type { Organization } from "@/lib/types";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { getEmailConfig } from "@/lib/email";
import { countEvents, isoDaysAgo } from "@/lib/events";

export const metadata: Metadata = { title: "إدارة المنصة" };

const STATE_TONE = { active_paid: "green", trialing: "gold", expired: "red", suspended: "gray" } as const;

export default async function PlatformPage() {
  await requirePlatformAdmin();
  const admin = createAdminClient();
  const since30 = isoDaysAgo(30);
  const [{ data: orgs }, { data: members }, { data: comps }, { data: ai }, { data: adOrgs }, { data: anyAnalysis }, views, signupViews, freeRuns, freeCta] = await Promise.all([
    admin.from("organizations").select("*").order("created_at", { ascending: false }),
    admin.from("organization_members").select("org_id,role,profiles(email,full_name)"),
    admin.from("competitors").select("org_id"),
    admin.from("analyses").select("org_id").neq("provider", "heuristic").eq("status", "completed").gte("created_at", startOfMonthIso()),
    admin.from("ads").select("org_id").limit(50000),
    admin.from("analyses").select("org_id").eq("status", "completed").limit(50000),
    countEvents("landing_view", since30),
    countEvents("signup_view", since30),
    countEvents("free_tool_run", since30),
    countEvents("free_tool_cta", since30),
  ]);
  const list = (orgs ?? []) as Organization[];
  const count = (rows: { org_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.org_id === id).length;
  type M = { org_id: string; role: string; profiles: { email: string | null; full_name: string | null } | null };
  const ownerOf = (id: string) => ((members ?? []) as unknown as M[]).find((m) => m.org_id === id && m.role === "admin")?.profiles;

  const states = list.map((o) => orgState(o));
  const mrr = list.reduce((s, o, i) => s + (states[i] === "active_paid" ? planOf(o).priceUsd : 0), 0);

  const emailCfg = await getEmailConfig();

  // قمع آخر 30 يوماً: من سجّل → أضاف منافس → أضاف إعلانات → حلّل → دفع
  const recent = list.filter((o) => o.created_at >= since30);
  const has = (rows: { org_id: string }[] | null) => new Set((rows ?? []).map((r) => r.org_id));
  const [cSet, aSet, nSet] = [has(comps), has(adOrgs), has(anyAnalysis)];
  const funnel = [
    { label: "زاروا الصفحة الرئيسية", value: views, hint: "زيارة واحدة لكل جلسة متصفح" },
    { label: "جرّبوا الأداة المجانية", value: freeRuns, hint: `ضغطوا «سجّل» بعدها: ${freeCta}` },
    { label: "فتحوا صفحة التسجيل", value: signupViews },
    { label: "سجّلوا", value: recent.length },
    { label: "أضافوا منافس", value: recent.filter((o) => cSet.has(o.id)).length },
    { label: "أضافوا إعلانات", value: recent.filter((o) => aSet.has(o.id)).length },
    { label: "شغّلوا تحليل", value: recent.filter((o) => nSet.has(o.id)).length },
    { label: "دفعوا", value: recent.filter((o) => orgState(o) === "active_paid").length },
  ];
  const top = Math.max(1, ...funnel.map((f) => f.value));

  return (
    <>
      <PageHeader title="إدارة المنصة" subtitle="كل مساحات العمل المسجّلة واشتراكاتها — تظهر لك فقط كمالك للمنصة" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="مساحات العمل" value={fmtNum(list.length)} />
        <Stat label="مشتركون" value={fmtNum(states.filter((s) => s === "active_paid").length)} />
        <Stat label="في التجربة" value={fmtNum(states.filter((s) => s === "trialing").length)} />
        <Stat label="الإيراد الشهري المتكرر" value={`${fmtNum(mrr)} $`} hint="من الاشتراكات الفعّالة حسب أسعار الباقات" />
      </div>
      <Card title="أرقام آخر 30 يوماً" className="mb-6">
        <div className="space-y-2.5">
          {funnel.map((f, i) => {
            const prev = i > 0 ? funnel[i - 1].value : null;
            const rate = prev ? Math.round((f.value / prev) * 100) : null;
            return (
              <div key={f.label} className="grid grid-cols-[9.5rem_1fr_5.5rem] items-center gap-3 text-sm">
                <span className="text-ink-300">{f.label}</span>
                <div className="h-6 overflow-hidden rounded-md bg-ink-800" title={f.hint}>
                  <div className="flex h-full items-center rounded-md bg-gold-500/80 px-2 text-xs font-bold text-black" style={{ width: `${Math.max(4, (f.value / top) * 100)}%` }}>
                    {fmtNum(f.value)}
                  </div>
                </div>
                <span className="text-left text-xs text-ink-500">{rate !== null && i > 0 ? `${rate}% من اللي قبله` : ""}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-500">العدّاد ما يحفظ أي بيانات شخصية للزوار. بدأ العدّ من يوم تفعيل هذه الميزة، فالأرقام الأولى قليلة.</p>
      </Card>
      <div className="mb-6"><NotificationsPanel configured={!!emailCfg.apiKey} /></div>
      <Card title="مساحات العمل">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr>
                <th className="p-2 text-right">المساحة</th>
                <th className="p-2 text-right">المالك</th>
                <th className="p-2 text-right">الباقة</th>
                <th className="p-2 text-right">الحالة</th>
                <th className="p-2 text-right">ينتهي</th>
                <th className="p-2 text-right">الاستهلاك</th>
                <th className="p-2 text-right">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o, i) => {
                const owner = ownerOf(o.id);
                const plan = planOf(o);
                const st = states[i];
                const end = st === "active_paid" ? o.paid_until : o.trial_ends_at;
                return (
                  <tr key={o.id} className="border-b border-ink-800 align-top last:border-0">
                    <td className="p-2">
                      <div className="font-medium">
                        {o.name}
                        {(o as Organization & { referred_by?: string | null }).referred_by ? (
                          <span className="mr-2 rounded-full bg-gold-500/10 px-2 py-0.5 text-[10px] text-gold-300" title={`دعوة من: ${list.find((x) => x.id === (o as Organization & { referred_by?: string | null }).referred_by)?.name ?? "—"}`}>🎁 إحالة</span>
                        ) : null}
                      </div>
                      <div className="text-xs text-ink-400">سُجّلت {fmtDate(o.created_at)}{o.contact_phone ? ` • ${o.contact_phone}` : ""}</div>
                    </td>
                    <td className="p-2 text-xs"><div>{owner?.full_name ?? "—"}</div><div className="text-ink-400" dir="ltr">{owner?.email}</div></td>
                    <td className="p-2">{plan.name}</td>
                    <td className="p-2"><Badge tone={STATE_TONE[st]}>{STATE_LABELS[st]}</Badge></td>
                    <td className="p-2 text-xs">{end ? `${fmtDate(end)} (${daysLeft(o) ?? 0} يوم)` : "—"}</td>
                    <td className="p-2 text-xs text-ink-300">
                      {count(comps, o.id)}/{plan.competitors} منافس<br />
                      {count(ai, o.id)}/{plan.aiAnalysesPerMonth} تحليل<br />
                      {count(members as unknown as { org_id: string }[], o.id)}/{plan.members} عضو
                    </td>
                    <td className="p-2"><PlatformOrgActions orgId={o.id} plan={o.plan as PlanId} suspended={o.status === "suspended"} plans={Object.values(PLANS).map((p) => ({ id: p.id, name: p.name }))} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
