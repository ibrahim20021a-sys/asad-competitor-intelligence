import type { Metadata } from "next";
import { UsersAdmin } from "@/components/UsersAdmin";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtDateTime } from "@/lib/format";
import { planOf } from "@/lib/plans";
import type { AppRole } from "@/lib/types";

export const metadata: Metadata = { title: "الفريق" };

const ACTION_LABELS: Record<string, string> = {
  "competitor.create": "إضافة منافس",
  "competitor.update": "تعديل منافس",
  "competitor.delete": "حذف منافس",
  "ads.fetch": "جلب إعلانات",
  "ad.manual_create": "إدخال إعلان يدوي",
  "ad.delete": "حذف إعلان",
  "ad.bulk_paste": "لصق جماعي",
  "ad.stop": "تسجيل توقف إعلان",
  "ad.reactivate": "إعادة تفعيل إعلان",
  "analysis.create": "تشغيل تحليل",
  "analysis.delete": "حذف تحليل",
  "client.create": "إضافة عميل",
  "client.update": "تعديل عميل",
  "client.delete": "حذف عميل",
  "member.add": "إضافة عضو",
  "member.role": "تغيير دور عضو",
  "member.remove": "إزالة عضو",
  "org.signup": "إنشاء مساحة العمل",
  "settings.update": "تعديل الإعدادات",
};

export default async function TeamPage() {
  const user = await requireUser(["admin"]);
  const org = user.org!;
  const admin = createAdminClient();
  const [{ data: members }, { data: logs }] = await Promise.all([
    admin.from("organization_members").select("user_id,role,created_at,profiles(id,email,full_name)").eq("org_id", org.id).order("created_at"),
    admin.from("audit_log").select("id,actor_id,action,details,created_at").eq("org_id", org.id).order("created_at", { ascending: false }).limit(50),
  ]);
  type Row = { user_id: string; role: AppRole; created_at: string; profiles: { id: string; email: string | null; full_name: string | null } | null };
  const rows = ((members ?? []) as unknown as Row[]).map((m) => ({
    id: m.user_id,
    email: m.profiles?.email ?? null,
    full_name: m.profiles?.full_name ?? null,
    role: m.role,
    created_at: m.created_at,
  }));
  const names = new Map(rows.map((r) => [r.id, r.full_name ?? r.email]));
  const plan = planOf(org);

  return (
    <>
      <PageHeader title="الفريق" subtitle={`أعضاء «${org.name}» — ${rows.length} من ${plan.members} في باقة ${plan.name}`} />
      <UsersAdmin users={rows} currentUserId={user.id} />
      <Card title="سجل النشاط (آخر 50 حدثاً)" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr><th className="p-2 text-right">الوقت</th><th className="p-2 text-right">العضو</th><th className="p-2 text-right">الحدث</th></tr>
            </thead>
            <tbody>
              {(logs ?? []).map((l) => (
                <tr key={l.id} className="border-b border-ink-800 last:border-0">
                  <td className="p-2 text-ink-400">{fmtDateTime(l.created_at)}</td>
                  <td className="p-2">{l.actor_id ? names.get(l.actor_id) ?? "—" : "النظام"}</td>
                  <td className="p-2">{ACTION_LABELS[l.action] ?? l.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
