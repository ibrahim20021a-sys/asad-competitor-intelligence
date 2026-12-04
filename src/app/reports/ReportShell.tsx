import Link from "next/link";
import { PrintButton } from "@/components/ActionButtons";
import { fmtDate, fmtDateTime } from "@/lib/format";

function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`grid place-items-center rounded-2xl bg-gold-500 font-black text-black ${large ? "h-20 w-20 text-3xl" : "h-10 w-10 text-base"}`}>
        اصعد
      </div>
      <div className="leading-tight">
        <div className={`font-bold ${large ? "text-2xl" : "text-sm"}`}>اصعد</div>
        <div className={`${large ? "text-sm" : "text-[10px]"} text-ink-400`}>للإعلانات والتسويق الرقمي</div>
      </div>
    </div>
  );
}

export function ReportShell({
  title,
  subtitle,
  backHref,
  preparedBy,
  client,
  reportType,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  preparedBy: string;
  client?: string | null;
  reportType?: string;
  children: React.ReactNode;
}) {
  const now = new Date().toISOString();
  return (
    <div className="report mx-auto max-w-5xl p-4 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
        <Link href={backHref} className="btn-ghost">→ رجوع</Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-ink-400 sm:inline">اختر «حفظ كـ PDF» في نافذة الطباعة</span>
          <PrintButton />
        </div>
      </div>

      {/* الغلاف */}
      <section className="report-cover avoid-break mb-10 flex min-h-[85vh] flex-col justify-between rounded-3xl border border-gold-700/50 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.18),transparent_55%)] p-10 print:min-h-[250mm] print:rounded-none print:border-0 print:p-0">
        <BrandMark large />
        <div>
          <div className="mb-3 text-sm font-semibold tracking-wide text-gold-500">{reportType ?? "تقرير تحليل المنافسين"}</div>
          <h1 className="text-4xl font-black leading-tight">{title}</h1>
          {client ? <div className="mt-4 text-xl text-ink-200">مُعدّ لـ: <span className="font-bold text-gold-400">{client}</span></div> : null}
          {subtitle ? <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-300">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-gold-500 pt-4 text-sm">
          <div>
            <div className="text-ink-400">التاريخ</div>
            <div className="font-semibold">{fmtDate(now)}</div>
          </div>
          <div>
            <div className="text-ink-400">أعدّه</div>
            <div className="font-semibold">{preparedBy}</div>
          </div>
          <div className="text-xs text-ink-500">سري — للاستخدام الداخلي ولعملاء اصعد</div>
        </div>
      </section>

      <header className="print-break mb-8 flex items-start justify-between border-b-2 border-gold-500 pb-4">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-xs text-ink-400">أُعدّ في {fmtDateTime(now)}{client ? ` • ${client}` : ""}</p>
        </div>
        <BrandMark />
      </header>
      <div className="space-y-6">{children}</div>
      <footer className="mt-10 border-t border-ink-700 pt-4 text-[11px] leading-6 text-ink-400">
        تقرير من اصعد للإعلانات والتسويق الرقمي. البيانات مصدرها مكتبة إعلانات Meta (الواجهة الرسمية أو نسخ يدوي من الموقع العام، ومعلَّمة بوضوح).
        تحليلات الجمهور استنتاجات، وأرقام الميزانية سيناريوهات تقديرية وليست أرقام صرف فعلية.
      </footer>
    </div>
  );
}
