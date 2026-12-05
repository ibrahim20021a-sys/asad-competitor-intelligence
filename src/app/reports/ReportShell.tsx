import Link from "next/link";
import { PrintButton } from "@/components/ActionButtons";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { ShareReportButton } from "@/components/ShareReportButton";

/** شعار مساحة العمل (اسم الشركة/الوكالة) — كل زبون تقاريره باسمه. */
function BrandMark({ brand, logoUrl, color, large = false }: { brand: string; logoUrl?: string | null; color?: string | null; large?: boolean }) {
  const words = brand.trim().split(/\s+/);
  const initials = words.length > 1 ? words[0][0] + words[1][0] : brand.trim().slice(0, 2);
  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt={brand} className={`shrink-0 rounded-2xl bg-white object-contain p-1 ${large ? "h-20 w-20" : "h-10 w-10"}`} />
      ) : (
        <div className={`grid shrink-0 place-items-center rounded-2xl bg-gold-500 font-black text-black ${large ? "h-20 w-20 text-3xl" : "h-10 w-10 text-base"}`} style={color ? { background: color } : undefined}>
          {initials}
        </div>
      )}
      <div className="leading-tight">
        <div className={`font-bold ${large ? "text-2xl" : "text-sm"}`}>{brand}</div>
        <div className={`${large ? "text-sm" : "text-[10px]"} text-ink-400`}>تقرير تحليل المنافسين</div>
      </div>
    </div>
  );
}

export function ReportShell({
  title,
  subtitle,
  backHref,
  preparedBy,
  brand,
  share,
  client,
  reportType,
  children,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  preparedBy: string;
  client?: string | null;
  reportType?: string;
  brand?: { name: string; logoUrl?: string | null; color?: string | null };
  share?: { kind: "client" | "competitor" | "analysis"; targetId: string };
  children: React.ReactNode;
}) {
  const brandName = brand?.name?.trim() || "اصعد CI";
  const accent = brand?.color ?? null;
  const now = new Date().toISOString();
  return (
    <div className="report mx-auto max-w-5xl p-4 sm:p-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-700 bg-ink-900 p-3">
        {backHref ? (
          <Link href={backHref} className="btn-ghost">→ رجوع</Link>
        ) : (
          <span className="text-sm text-ink-300">تقرير مُرسل من <b className="text-gold-400">{brandName}</b></span>
        )}
        <div className="flex flex-wrap items-center gap-2">
          {share ? <ShareReportButton kind={share.kind} targetId={share.targetId} /> : null}
          <span className="hidden text-xs text-ink-400 sm:inline">اختر «حفظ كـ PDF» في نافذة الطباعة</span>
          <PrintButton />
        </div>
      </div>

      {/* الغلاف */}
      <section style={accent ? { borderColor: accent, background: `radial-gradient(ellipse at top right, ${accent}2e, transparent 55%)` } : undefined} className="report-cover avoid-break mb-10 flex min-h-[85vh] flex-col justify-between rounded-3xl border border-gold-700/50 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.18),transparent_55%)] p-10 print:min-h-[250mm] print:rounded-none print:border-0 print:p-0">
        <BrandMark brand={brandName} logoUrl={brand?.logoUrl} color={accent} large />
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
          <div className="text-xs text-ink-500">سري — مُعدّ من {brandName}</div>
        </div>
      </section>

      <header className="print-break mb-8 flex items-start justify-between border-b-2 border-gold-500 pb-4">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="mt-1 text-xs text-ink-400">أُعدّ في {fmtDateTime(now)}{client ? ` • ${client}` : ""}</p>
        </div>
        <BrandMark brand={brandName} logoUrl={brand?.logoUrl} color={accent} />
      </header>
      <div className="space-y-6">{children}</div>
      <footer className="mt-10 border-t border-ink-700 pt-4 text-[11px] leading-6 text-ink-400">
        تقرير من {brandName}، أُعدّ عبر منصة{" "}
        <a href="https://asad-competitor-intelligence.vercel.app/?utm_source=report" className="text-gold-500 underline">اصعد CI</a>. البيانات مصدرها مكتبة إعلانات Meta (الواجهة الرسمية أو نسخ يدوي من الموقع العام، ومعلَّمة بوضوح).
        تحليلات الجمهور استنتاجات، وأرقام الميزانية سيناريوهات تقديرية وليست أرقام صرف فعلية.
      </footer>
    </div>
  );
}
