import { Logo, Notice } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function SetupPage() {
  const checks = [
    ["NEXT_PUBLIC_SUPABASE_URL", Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)],
    ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)],
    ["SUPABASE_SECRET_KEY", Boolean(process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY)],
    ["APP_ENCRYPTION_KEY", Boolean(process.env.APP_ENCRYPTION_KEY)],
  ] as const;
  return (
    <main className="mx-auto max-w-xl p-6">
      <div className="mb-6"><Logo /></div>
      <h1 className="mb-4 text-xl font-bold">إعداد التطبيق غير مكتمل</h1>
      <Notice tone="warn">أضف متغيرات البيئة التالية في ملف .env.local (أو إعدادات الاستضافة) ثم أعد تشغيل التطبيق. التفاصيل في README.</Notice>
      <ul className="card mt-4 space-y-2 text-sm">
        {checks.map(([k, ok]) => (
          <li key={k} className="flex items-center justify-between" dir="ltr">
            <code>{k}</code>
            <span className={ok ? "text-emerald-400" : "text-red-400"}>{ok ? "✓" : "✗ missing"}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}
