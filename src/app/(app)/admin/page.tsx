import type { Metadata } from "next";
import { UsersAdmin } from "@/components/UsersAdmin";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtDateTime } from "@/lib/format";
import type { Profile } from "@/lib/types";

export const metadata: Metadata = { title: "لوحة الإدارة" };

const ACTION_LABELS: Record<string, string> = {
  "competitor.create": "إضافة منافس",
  "competitor.update": "تعديل منافس",
  "competitor.delete": "حذف منافس",
  "ads.fetch": "جلب إعلانات",
  "ad.manual_create": "إدخال إعلان يدوي",
  "ad.delete": "حذف إعلان",
  "analysis.create": "تشغيل تحليل",
  "analysis.delete": "حذف تحليل",
  "settings.update": "تعديل الإعدادات",
  "user.create": "إنشاء مستخدم",
  "user.update": "تعديل مستخدم",
  "client.create": "إضافة عميل",
  "client.update": "تعديل عميل",
  "client.delete": "حذف عميل",
  "ad.bulk_paste": "لصق جماعي",
  "ad.stop": "تسجيل توقف إعلان",
  "ad.reactivate": "إعادة تفعيل إعلان",
};

export default async function AdminPage() {
  const user = await requireUser(["admin"]);
  const admin = createAdminClient();
  const [{ data: users }, { data: logs }] = await Promise.all([
    admin.from("profiles").select("id,email,full_name,role,is_active,created_at").order("created_at"),
    admin.from("audit_log").select("id,actor_id,action,entity,entity_id,details,created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  const names = new Map((users ?? []).map((u) => [u.id, u.full_name ?? u.email]));

  return (
    <>
      <PageHeader title="لوحة الإدارة" subtitle="المستخدمون والصلاحيات وسجل التدقيق" />
      <UsersAdmin users={(users ?? []) as Profile[]} currentUserId={user.id} />
      <Card title="سجل التدقيق (آخر 50 حدثاً)" className="mt-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr><th className="p-2 text-right">الوقت</th><th className="p-2 text-right">المستخدم</th><th className="p-2 text-right">الحدث</th><th className="p-2 text-right">تفاصيل</th></tr>
            </thead>
            <tbody>
              {(logs ?? []).map((l) => (
                <tr key={l.id} className="border-b border-ink-800 last:border-0">
                  <td className="p-2 text-ink-400">{fmtDateTime(l.created_at)}</td>
                  <td className="p-2">{l.actor_id ? names.get(l.actor_id) ?? "—" : "النظام"}</td>
                  <td className="p-2">{ACTION_LABELS[l.action] ?? l.action}</td>
                  <td className="max-w-xs truncate p-2 font-mono text-xs text-ink-400" dir="ltr">{l.details ? JSON.stringify(l.details) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
