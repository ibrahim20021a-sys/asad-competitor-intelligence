import Link from "next/link";
import type { Metadata } from "next";
import { CompareSelector } from "@/components/CompareSelector";
import { CompareBars } from "@/components/Charts";
import { Card, EmptyState, Notice, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { budgetFor } from "@/lib/services/analyze";
import { getSetting } from "@/lib/settings";
import { fmtDateTime, fmtMoney, fmtNum, platformLabel } from "@/lib/format";
import type { Ad, Competitor } from "@/lib/types";

export const metadata: Metadata = { title: "المقارنة" };

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const user = await requireUser();
  const { ids: idsParam } = await searchParams;
  const supabase = await createClient();
  const [{ data: comps }, { data: allAds }] = await Promise.all([
    supabase.from("competitors").select("*").eq("status", "active").order("name"),
    supabase.from("ads").select("competitor_id").limit(10000),
  ]);
  const competitors = (comps ?? []) as Competitor[];
  const counts = new Map<string, number>();
  for (const a of allAds ?? []) counts.set(a.competitor_id, (counts.get(a.competitor_id) ?? 0) + 1);

  const ids = (idsParam ?? "").split(",").filter((x) => competitors.some((c) => c.id === x)).slice(0, 8);
  const selected = ids.map((id) => competitors.find((c) => c.id === id)!);

  let rows: { c: Competitor; ads: Ad[]; budget: ReturnType<typeof budgetFor> | null; budgetError?: string }[] = [];
  let pastComparisons: { id: string; title: string; created_at: string }[] = [];
  if (selected.length >= 2) {
    const { data: adsData } = await supabase.from("ads").select("*").in("competitor_id", ids).limit(5000);
    const ads = (adsData ?? []) as Ad[];
    let assumptions: string | null = null;
    try {
      assumptions = await getSetting("budget_assumptions");
    } catch {
      assumptions = null;
    }
    rows = selected.map((c) => {
      const list = ads.filter((a) => a.competitor_id === c.id);
      try {
        return { c, ads: list, budget: budgetFor(list, c, assumptions) };
      } catch (e) {
        return { c, ads: list, budget: null, budgetError: (e as Error).message };
      }
    });
    const { data: past } = await supabase
      .from("analyses")
      .select("id,title,created_at")
      .eq("kind", "comparison")
      .contains("competitor_ids", ids)
      .order("created_at", { ascending: false })
      .limit(5);
    pastComparisons = past ?? [];
  }

  return (
    <>
      <PageHeader title="مقارنة المنافسين" subtitle="مؤشرات حسابية من البيانات المحفوظة + مقارنة نوعية بالذكاء الاصطناعي" />
      {competitors.length < 2 ? (
        <EmptyState title="تحتاج منافسَين على الأقل" description="أضف منافسين لتفعيل المقارنة." />
      ) : (
        <>
          <CompareSelector
            competitors={competitors.map((c) => ({ id: c.id, name: c.name, ads: counts.get(c.id) ?? 0 }))}
            selected={ids}
            canRun={canEdit(user.role)}
          />
          {rows.length ? (
            <div className="mt-6 space-y-4">
              <Card title="مؤشرات النشاط">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-sm">
                    <thead className="border-b border-ink-700 text-xs text-ink-400">
                      <tr>
                        <th className="p-2 text-right">المؤشر</th>
                        {rows.map((r) => <th key={r.c.id} className="p-2 text-right text-gold-400"><Link href={`/competitors/${r.c.id}`}>{r.c.name}</Link></th>)}
                      </tr>
                    </thead>
                    <tbody className="[&_td]:p-2 [&_tr]:border-b [&_tr]:border-ink-800">
                      <tr><td className="text-ink-400">إجمالي الإعلانات</td>{rows.map((r) => <td key={r.c.id}>{fmtNum(r.ads.length)}</td>)}</tr>
                      <tr><td className="text-ink-400">النشطة</td>{rows.map((r) => <td key={r.c.id}>{fmtNum(r.budget?.signals.activeAds ?? r.ads.filter((a) => a.is_active).length)}</td>)}</tr>
                      <tr><td className="text-ink-400">بدأت خلال 30 يوماً</td>{rows.map((r) => <td key={r.c.id}>{fmtNum(r.budget?.signals.newLast30Days)}</td>)}</tr>
                      <tr><td className="text-ink-400">متوسط أيام التشغيل</td>{rows.map((r) => <td key={r.c.id}>{fmtNum(r.budget?.signals.avgRunningDays)}</td>)}</tr>
                      <tr><td className="text-ink-400">المنصات</td>{rows.map((r) => <td key={r.c.id} className="text-xs">{Object.entries(r.budget?.signals.platforms ?? {}).map(([p, n]) => `${platformLabel(p)} ${n}`).join("، ") || "—"}</td>)}</tr>
                      <tr><td className="text-ink-400">الشهري التقديري</td>{rows.map((r) => <td key={r.c.id} dir="ltr" className="text-right">{r.budget ? `${fmtMoney(r.budget.monthly.low, r.budget.currency)} – ${fmtMoney(r.budget.monthly.high, r.budget.currency)}` : r.budgetError ?? "—"}</td>)}</tr>
                      <tr><td className="text-ink-400">درجة الثقة</td>{rows.map((r) => <td key={r.c.id}>{r.budget ? `${r.budget.confidence.level} (${r.budget.confidence.score})` : "—"}</td>)}</tr>
                    </tbody>
                  </table>
                </div>
              </Card>
              <Card title="سيناريوهات الصرف الشهري التقديري">
                <CompareBars
                  data={rows.map((r) => ({ name: r.c.name, low: r.budget?.monthly.low ?? 0, mid: r.budget?.monthly.mid ?? 0, high: r.budget?.monthly.high ?? 0 }))}
                  keys={[{ key: "low", label: "متحفّظ", color: "#7d6418" }, { key: "mid", label: "متوسط", color: "#d4af37" }, { key: "high", label: "مرتفع", color: "#f3dc8f" }]}
                />
                <Notice tone="warn" className="mt-3">سيناريوهات مبنية على افتراضات قابلة للتعديل وعلى نطاقات Meta المنشورة إن وُجدت — ليست ميزانيات حقيقية للمنافسين.</Notice>
              </Card>
              {pastComparisons.length ? (
                <Card title="مقارنات سابقة لهذه المجموعة">
                  <ul className="divide-y divide-ink-800 text-sm">
                    {pastComparisons.map((p) => (
                      <li key={p.id} className="flex justify-between py-2">
                        <Link href={`/analyses/${p.id}`} className="hover:text-gold-400">{p.title}</Link>
                        <span className="text-xs text-ink-400">{fmtDateTime(p.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}
