import { notFound } from "next/navigation";
import { AnalysisRenderer } from "@/components/AnalysisRenderer";
import { BudgetView } from "@/components/AnalysisViews";
import { Card, Notice, Stat } from "@/components/ui";
import { ReportShell } from "@/app/reports/ReportShell";
import type { ReportViewProps } from "@/app/reports/_views/types";
import { budgetFor } from "@/lib/services/analyze";
import { getSetting } from "@/lib/settings";
import { daysSince, fmtDate, fmtDateTime, fmtNum, platformLabel } from "@/lib/format";
import { KIND_LABELS, SOURCE_LABELS, type Ad, type Analysis, type Competitor } from "@/lib/types";

export async function CompetitorReportView({ db, orgId, id, preparedBy, brand, shared }: ReportViewProps) {
  const { data } = await db.from("competitors").select("*").eq("id", id).eq("org_id", orgId).maybeSingle();
  if (!data) notFound();
  const c = data as Competitor;
  const { data: clientRow } = c.client_id ? await db.from("clients").select("name").eq("id", c.client_id).eq("org_id", orgId).maybeSingle() : { data: null };

  const [{ data: adsData }, { data: anData }] = await Promise.all([
    db.from("ads").select("*").eq("competitor_id", id).eq("org_id", orgId).order("start_date", { ascending: false }).limit(500),
    db.from("analyses").select("*").eq("org_id", orgId).contains("competitor_ids", [id]).eq("status", "completed").in("kind", ["content", "audience"]).order("created_at", { ascending: false }).limit(20),
  ]);
  const ads = (adsData ?? []) as Ad[];
  const active = ads.filter((a) => a.is_active);
  const latest = (["content", "audience"] as const)
    .map((k) => (anData as Analysis[] | null)?.find((a) => a.kind === k))
    .filter(Boolean) as Analysis[];

  let budget = null;
  let budgetError: string | null = null;
  try {
    budget = budgetFor(ads, c, await getSetting("budget_assumptions"));
  } catch (e) {
    budgetError = (e as Error).message;
  }

  return (
    <ReportShell
      title={`تقرير المنافس: ${c.name}`}
      subtitle={`${c.industry ?? "بدون قطاع"} • ${c.country} • آخر تحديث للبيانات ${fmtDate(c.last_fetched_at)}`}
      backHref={shared ? undefined : `/competitors/${c.id}`}
      client={clientRow?.name ?? null}
      reportType="تقرير منافس"
      preparedBy={preparedBy}
      brand={brand}
      share={shared ? undefined : { kind: "competitor", targetId: id }}
    >
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="الإعلانات النشطة" value={fmtNum(active.length)} />
        <Stat label="إجمالي المحفوظ" value={fmtNum(ads.length)} />
        <Stat label="من Meta API" value={fmtNum(ads.filter((a) => a.source === "meta_ad_library").length)} />
        <Stat label="إدخال يدوي" value={fmtNum(ads.filter((a) => a.source === "manual").length)} />
      </div>

      {ads.length === 0 ? (
        <Notice tone="warn" title="لا توجد بيانات إعلانات">لم تُحفظ أي إعلانات لهذا المنافس، لذلك لا يتضمن التقرير تحليلاً للمحتوى.</Notice>
      ) : null}

      <section>
        <h2 className="mb-3 text-lg font-bold text-gold-400">1. الإعلانات النشطة</h2>
        {active.length ? (
          <div className="space-y-3">
            {active.slice(0, 40).map((a) => (
              <div key={a.id} className="avoid-break rounded-xl border border-ink-700 p-3 text-sm">
                <div className="mb-1 flex flex-wrap gap-x-4 text-xs text-ink-400">
                  <span>#{a.id.slice(0, 8)}</span>
                  <span>{SOURCE_LABELS[a.source]}</span>
                  <span>البدء: {fmtDate(a.start_date)} ({daysSince(a.start_date) ?? "—"} يوماً)</span>
                  <span>{a.platforms.map(platformLabel).join("، ")}</span>
                </div>
                {a.link_title ? <div className="font-semibold">{a.link_title}</div> : null}
                <p className="whitespace-pre-line leading-7">{a.body ?? "—"}</p>
                {a.library_url ? <div className="mt-1 break-all text-[10px] text-ink-400" dir="ltr">{a.library_url}</div> : null}
              </div>
            ))}
            {active.length > 40 ? <p className="text-xs text-ink-400">+ {active.length - 40} إعلان نشط آخر غير معروض.</p> : null}
          </div>
        ) : <p className="text-sm text-ink-400">لا توجد إعلانات نشطة مرصودة.</p>}
      </section>

      <section className="print-break">
        <h2 className="mb-3 text-lg font-bold text-gold-400">2. تقدير الميزانية (محسوب وقت إعداد التقرير)</h2>
        {budget ? <BudgetView estimate={budget} /> : <Notice tone="error">{budgetError}</Notice>}
      </section>

      {latest.map((a, i) => (
        <section key={a.id} className="print-break">
          <h2 className="mb-1 text-lg font-bold text-gold-400">{i + 3}. {KIND_LABELS[a.kind]}</h2>
          <p className="mb-3 text-xs text-ink-400">آخر تحليل بتاريخ {fmtDateTime(a.created_at)} • {a.model}</p>
          <AnalysisRenderer analysis={a} />
        </section>
      ))}
      {latest.length < 2 ? (
        <Card title="تحليلات غير متوفرة">
          <p className="text-sm text-ink-300">شغّل «تحليل المحتوى» و«استنتاج الجمهور» من صفحة المنافس لتضمينهما في التقرير.</p>
        </Card>
      ) : null}
    </ReportShell>
  );
}
