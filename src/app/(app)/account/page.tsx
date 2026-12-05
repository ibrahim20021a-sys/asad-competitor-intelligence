import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/types";
import { EmailPrefs } from "@/components/EmailPrefs";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "حسابي" };

export default async function AccountPage() {
  const user = await requireUser();
  const { data: prefs } = await createAdminClient().from("profiles").select("email_reports").eq("id", user.id).maybeSingle();
  return (
    <>
      <PageHeader title="حسابي" subtitle="بيانات حسابك وتغيير كلمة المرور" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="البيانات">
          <dl className="grid grid-cols-3 gap-y-3 text-sm">
            <dt className="text-ink-400">الاسم</dt><dd className="col-span-2">{user.full_name ?? "—"}</dd>
            <dt className="text-ink-400">البريد</dt><dd className="col-span-2" dir="ltr">{user.email}</dd>
            <dt className="text-ink-400">الصلاحية</dt><dd className="col-span-2 text-gold-400">{ROLE_LABELS[user.role]}</dd>
          </dl>
        </Card>
        <ChangePasswordForm />
        <EmailPrefs initial={prefs?.email_reports ?? true} />
      </div>
    </>
  );
}
