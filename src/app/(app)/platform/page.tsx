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

export const metadata: Metadata = { title: "إدارة المنصة" };

const STATE_TONE = { active_paid: "green", trialing: "gold", expired: "red", suspended: "gray" } as const;

export default async function PlatformPage() {
  await requirePlatformAdmin();
  const admin = createAdminClient();
  const [{ data: orgs }, { data: members }, { data: comps }, { data: ai }] = await Promise.all([
    admin.from("organizations").select("*").order("created_at", { ascending: false }),
    admin.from("organization_members").select("org_id,role,profiles(email,full_name)"),
    admin.from("competitors").select("org_id"),
    admin.from("analyses").select("org_id").neq("provider", "heuristic").eq("status", "completed").gte("created_at", startOfMonthIso()),
  ]);
  const list = (orgs ?? []) as Organization[];
  const count = (rows: { org_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.org_id === id).length;
  type M = { org_id: string; role: string; profiles: { email: string | null; full_name: string | null } | null };
  const ownerOf = (id: string) => ((members ?? []) as unknown as M[]).find((m) => m.org_id === id && m.role === "admin")?.profiles;

  const states = list.map((o) => orgState(o));
  const mrr = list.reduce((s, o, i) => s + (states[i] === "active_paid" ? planOf(o).priceUsd : 0), 0);

  const emailCfg = await getEmailConfig();

  return (
    <>
      <PageHeader title="إدارة المنصة" subtitle="كل مساحات العمل المسجّلة واشتراكاتها — تظهر لك فقط كمالك للمنصة" />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="مساحات العمل" value={fmtNum(list.length)} />
        <Stat label="مشتركون" value={fmtNum(states.filter((s) => s === "active_paid").length)} />
        <Stat label="في التجربة" value={fmtNum(states.filter((s) => s === "trialing").length)} />
        <Stat label="الإيراد الشهري المتكرر" value={`${fmtNum(mrr)} $`} hint="من الاشتراكات الفعّالة حسب أسعار الباقات" />
      </div>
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
                      <div className="font-medium">{o.name}</div>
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
