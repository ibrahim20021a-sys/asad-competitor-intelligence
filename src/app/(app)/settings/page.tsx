import type { Metadata } from "next";
import { SettingsForm } from "@/components/SettingsForm";
import { Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { listPublicSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "إعدادات API" };

export default async function SettingsPage() {
  await requireUser(["admin"]);
  let settings;
  let error: string | null = null;
  try {
    settings = await listPublicSettings();
  } catch (e) {
    error = (e as Error).message;
  }
  return (
    <>
      <PageHeader title="إعدادات API" subtitle="المفاتيح تُخزَّن مشفّرة (AES-256-GCM) ولا تُعرض كاملة أبداً" />
      <Notice tone="info" className="mb-4" title="عن Meta Ad Library API">
        الواجهة الرسمية تُرجع الإعلانات التجارية فقط إذا وصلت إلى الاتحاد الأوروبي/المملكة المتحدة، إضافة إلى إعلانات القضايا الاجتماعية والسياسة في كل الدول.
        بيانات الصرف تُنشر كنطاقات للإعلانات السياسية فقط. يتطلب الوصول تطبيقاً في developers.facebook.com وتأكيد الهوية.
      </Notice>
      {!process.env.APP_ENCRYPTION_KEY ? (
        <Notice tone="error" className="mb-4">APP_ENCRYPTION_KEY غير مضبوط — لا يمكن حفظ المفاتيح السرية في قاعدة البيانات.</Notice>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : <SettingsForm initial={settings!} />}
    </>
  );
}
