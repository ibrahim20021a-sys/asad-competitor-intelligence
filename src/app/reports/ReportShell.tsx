import Link from "next/link";
import { PrintButton } from "@/components/ActionButtons";
import { Logo } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";

export function ReportShell({
  title,
  subtitle,
  backHref,
  preparedBy,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  preparedBy: string;
  children: React.ReactNode;
}) {
  return (
    <div className="report mx-auto max-w-5xl p-4 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
        <Link href={backHref} className="btn-ghost">→ رجوع</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-ink-400 sm:inline">اختر «حفظ كـ PDF» في نافذة الطباعة</span>
          <PrintButton />
        </div>
      </div>
      <header className="mb-8 flex items-start justify-between border-b-2 border-gold-500 pb-4">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-ink-300">{subtitle}</p> : null}
          <p className="mt-2 text-xs text-ink-400">أُعدّ في {fmtDateTime(new Date().toISOString())} • بواسطة {preparedBy}</p>
        </div>
        <Logo />
      </header>
      <div className="space-y-6">{children}</div>
      <footer className="mt-10 border-t border-ink-700 pt-4 text-[11px] leading-6 text-ink-400">
        تقرير داخلي سري لشركة اصعد للإعلانات والتسويق الرقمي. البيانات مصدرها Meta Ad Library (الواجهة الرسمية) أو إدخالات يدوية من مصادر عامة معلَّمة بوضوح.
        تحليلات الجمهور استنتاجات، وأرقام الميزانية سيناريوهات تقديرية وليست أرقام صرف فعلية.
      </footer>
    </div>
  );
}
