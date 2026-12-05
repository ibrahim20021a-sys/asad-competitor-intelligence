import { notFound } from "next/navigation";
import { AnalysisRenderer } from "@/components/AnalysisRenderer";
import { Card, List, Notice, Stat } from "@/components/ui";
import { ReportShell } from "@/app/reports/ReportShell";
import { requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import { LockedFeature } from "@/components/LockedFeature";
import { createClient } from "@/lib/supabase/server";
import { budgetFor } from "@/lib/services/analyze";
import { getSetting } from "@/lib/settings";
import { computeTracking } from "@/lib/tracking";
import { fmtDateTime, fmtMoney, fmtNum } from "@/lib/format";
import { contentResultSchema } from "@/lib/ai/schemas";
import type { Ad, Analysis, Client, Competitor } from "@/lib/types";

export default async function ClientReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!hasFeature(user.org!, "client_reports")) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <LockedFeature feature="client_reports" text="تقرير جاهز للعميل بغلاف وهوية وملخص تنفيذي. متوفر في باقة" />
      </div>
    );
  }
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const client = data as Client;
  const { data: compData } = await supabase.from("competitors").select("*").eq("client_id", id).order("name");
  const competitors = (compData ?? []) as Competitor[];
  const ids = competitors.map((c) => c.id);

  const [{ data: adsData }, { data: anData }] = await Promise.all([
    ids.length ? supabase.from("ads").select("*").in("competitor_id", ids).limit(5000) : Promise.resolve({ data: [] }),
    ids.length
      ? supabase.from("analyses").select("*").eq("status", "completed").overlaps("competitor_ids", ids).order("created_at", { ascending: false }).limit(40)
      : Promise.resolve({ data: [] }),
  ]);
  const ads = (adsData ?? []) as Ad[];
  const analyses = (anData ?? []) as Analysis[];
  let assumptions: string | null = null;
  try {
    assumptions = await getSetting("budget_assumptions");
  } catch {
    assumptions = null;
  }

  const rows = competitors.map((c) => {
    const list = ads.filter((a) => a.competitor_id === c.id);
    let budget = null;
    try {
      budget = budgetFor(list, c, assumptions);
    } catch {
      budget = null;
    }
    const content = analyses.find((a) => a.kind === "content" && a.competitor_ids.length === 1 && a.competitor_ids[0] === c.id);
    const parsed = content ? contentResultSchema.safeParse(content.result) : null;
    return { c, list, active: list.filter((a) => a.is_active).length, budget, tracking: computeTracking(list), content: parsed?.success ? parsed.data : null };
  });
  const comparison = analyses.find((a) => a.kind === "comparison");
  const ideas = analyses.find((a) => a.kind === "ideas" && (a.client_id === id || a.client_id === null));

  const totalActive = rows.reduce((s, r) => s + r.active, 0);
  const started7 = rows.reduce((s, r) => s + r.tracking.last7.started, 0);
  const mostActive = [...rows].sort((a, b) => b.active - a.active)[0];

  return (
    <ReportShell
      title={`تقرير المنافسين — ${client.name}`}
      subtitle={`${client.industry ?? ""}${client.industry ? " • " : ""}${competitors.length} منافس • ${ads.length} إعلان محلَّل`}
      client={client.name}
      reportType="تقرير تحليل المنافسين الإعلاني"
      backHref={`/clients/${client.id}`}
      preparedBy={user.full_name ?? user.email ?? ""}
    >
      <section className="avoid-break">
        <h2 className="mb-3 text-lg font-bold text-gold-400">الملخص التنفيذي</h2>
        <Card>
          <ul className="list-inside list-disc space-y-2 text-sm leading-7 text-ink-200 marker:text-gold-500">
            <li>يتابع التقرير {fmtNum(competitors.length)} منافساً لـ {client.name}، لديهم {fmtNum(totalActive)} إعلاناً نشطاً حالياً من أصل {fmtNum(ads.length)} محفوظ.</li>
            {mostActive && mostActive.active > 0 ? <li>الأكثر نشاطاً: <b>{mostActive.c.name}</b> بـ {fmtNum(mostActive.active)} إعلاناً نشطاً.</li> : null}
            <li>خلال آخر 7 أيام بدأ المنافسون {fmtNum(started7)} إعلاناً جديداً.</li>
            {comparison ? <li>{(comparison.result as { ai?: { summary?: string } })?.ai?.summary}</li> : null}
            {ideas ? <li>التموضع المقترح: {(ideas.result as { positioning?: string })?.positioning}</li> : null}
          </ul>
          {!comparison || !ideas ? (
            <p className="mt-3 text-xs text-ink-400">
              {!comparison ? "شغّل «مقارنة منافسي العميل» لإضافة خلاصة المقارنة. " : ""}
              {!ideas ? "شغّل «توليد أفكار إعلانية» لإضافة التموضع والأفكار." : ""}
            </p>
          ) : null}
        </Card>
      </section>

      <section className="avoid-break">
        <h2 className="mb-3 text-lg font-bold text-gold-400">نظرة عامة على المنافسين</h2>
        <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="المنافسون" value={fmtNum(competitors.length)} />
          <Stat label="إعلانات نشطة" value={fmtNum(totalActive)} />
          <Stat label="بدأت آخر 7 أيام" value={fmtNum(started7)} />
          <Stat label="إعلانات محلَّلة" value={fmtNum(ads.length)} />
        </div>
        <Card>
          <table className="w-full text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr>
                <th className="p-2 text-right">المنافس</th>
                <th className="p-2 text-right">نشطة</th>
                <th className="p-2 text-right">جديدة (7 أيام)</th>
                <th className="p-2 text-right">الشهري التقديري</th>
                <th className="p-2 text-right">الثقة</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.c.id} className="border-b border-ink-800 last:border-0">
                  <td className="p-2 font-medium">{r.c.name}</td>
                  <td className="p-2">{fmtNum(r.active)}</td>
                  <td className="p-2">{fmtNum(r.tracking.last7.started)}</td>
                  <td className="p-2" dir="ltr">{r.budget && r.budget.method !== "insufficient" ? `${fmtMoney(r.budget.monthly.low, r.budget.currency)} – ${fmtMoney(r.budget.monthly.high, r.budget.currency)}` : "—"}</td>
                  <td className="p-2">{r.budget ? r.budget.confidence.level : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-ink-500">الميزانية سيناريوهات مبنية على افتراضات معلنة، وليست صرفاً فعلياً.</p>
        </Card>
      </section>

      {rows.filter((r) => r.content).length ? (
        <section className="print-break">
          <h2 className="mb-3 text-lg font-bold text-gold-400">رسائل كل منافس</h2>
          <div className="space-y-4">
            {rows.filter((r) => r.content).map((r) => (
              <Card key={r.c.id} title={r.c.name} className="avoid-break">
                <p className="mb-3 text-sm leading-7 text-ink-200">{r.content!.summary}</p>
                <div className="grid gap-4 md:grid-cols-2">
                  <div><div className="mb-1 text-xs text-ink-400">العروض</div><List items={r.content!.offers.map((o) => o.offer)} empty="لا عروض صريحة" /></div>
                  <div><div className="mb-1 text-xs text-ink-400">نقاط الضعف</div><List items={r.content!.weaknesses} /></div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {comparison ? (
        <section className="print-break">
          <h2 className="mb-1 text-lg font-bold text-gold-400">المقارنة</h2>
          <p className="mb-3 text-xs text-ink-400">بتاريخ {fmtDateTime(comparison.created_at)}</p>
          <AnalysisRenderer analysis={comparison} />
        </section>
      ) : null}

      {ideas ? (
        <section className="print-break">
          <h2 className="mb-1 text-lg font-bold text-gold-400">الأفكار الإعلانية المقترحة</h2>
          <p className="mb-3 text-xs text-ink-400">بتاريخ {fmtDateTime(ideas.created_at)}</p>
          <AnalysisRenderer analysis={ideas} />
        </section>
      ) : (
        <Notice tone="info">لم تُولَّد أفكار إعلانية لهذا العميل بعد.</Notice>
      )}
    </ReportShell>
  );
}
