import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Pencil, Plus } from "lucide-react";
import { IdeasRunner } from "@/components/IdeasRunner";
import { CompareBars } from "@/components/Charts";
import { Badge, Card, EmptyState, PageHeader, Stat } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import { LockedButton } from "@/components/LockedFeature";
import { createClient } from "@/lib/supabase/server";
import { budgetFor } from "@/lib/services/analyze";
import { getSetting } from "@/lib/settings";
import { fmtDateTime, fmtMoney, fmtNum } from "@/lib/format";
import { KIND_LABELS, type Ad, type AnalysisKind, type Client, type Competitor } from "@/lib/types";

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const client = data as Client;

  const { data: compData } = await supabase.from("competitors").select("*").eq("client_id", id).order("name");
  const competitors = (compData ?? []) as Competitor[];
  const ids = competitors.map((c) => c.id);
  const [{ data: adsData }, { data: analyses }] = await Promise.all([
    ids.length ? supabase.from("ads").select("*").in("competitor_id", ids).limit(5000) : Promise.resolve({ data: [] }),
    supabase.from("analyses").select("id,kind,title,status,created_at").or(`client_id.eq.${id}${ids.length ? `,competitor_ids.ov.{${ids.join(",")}}` : ""}`).order("created_at", { ascending: false }).limit(15),
  ]);
  const ads = (adsData ?? []) as Ad[];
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
    return { c, total: list.length, active: list.filter((a) => a.is_active).length, budget };
  });
  const editable = canEdit(user.role);

  return (
    <>
      <PageHeader
        title={client.name}
        subtitle={<span className="flex gap-2">{client.industry ?? "بدون قطاع"} {client.status === "archived" ? <Badge>مؤرشف</Badge> : null}</span>}
        actions={
          <>
            {hasFeature(user.org!, "client_reports") ? (
              <Link href={`/reports/clients/${client.id}`} className="btn-gold"><FileText className="h-4 w-4" /> تقرير العميل PDF</Link>
            ) : (
              <LockedButton feature="client_reports" label="تقرير العميل PDF" />
            )}
            {editable ? <Link href={`/clients/${client.id}/edit`} className="btn-ghost"><Pencil className="h-4 w-4" /> تعديل</Link> : null}
          </>
        }
      />
      {client.brief ? <Card className="mb-6"><p className="whitespace-pre-line text-sm leading-7 text-ink-300">{client.brief}</p></Card> : null}

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="المنافسون" value={fmtNum(competitors.length)} />
        <Stat label="إعلاناتهم النشطة" value={fmtNum(rows.reduce((s, r) => s + r.active, 0))} />
        <Stat label="الإعلانات المحفوظة" value={fmtNum(ads.length)} />
        <Stat label="التحليلات" value={fmtNum(analyses?.length ?? 0)} />
      </div>

      <Card title="المنافسون" className="mb-6"
        action={editable ? <Link href={`/competitors/new?client=${client.id}`} className="btn-ghost px-3 py-1 text-xs"><Plus className="h-3.5 w-3.5" /> إضافة منافس</Link> : null}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-ink-700 text-xs text-ink-400">
                <tr>
                  <th className="p-2 text-right">المنافس</th>
                  <th className="p-2 text-right">نشطة</th>
                  <th className="p-2 text-right">الإجمالي</th>
                  <th className="p-2 text-right">الشهري التقديري (متحفّظ – مرتفع)</th>
                  <th className="p-2 text-right">الثقة</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.c.id} className="border-b border-ink-800 last:border-0">
                    <td className="p-2"><Link href={`/competitors/${r.c.id}`} className="text-gold-400 hover:underline">{r.c.name}</Link></td>
                    <td className="p-2">{fmtNum(r.active)}</td>
                    <td className="p-2">{fmtNum(r.total)}</td>
                    <td className="p-2" dir="ltr">{r.budget && r.budget.method !== "insufficient" ? `${fmtMoney(r.budget.monthly.low, r.budget.currency)} – ${fmtMoney(r.budget.monthly.high, r.budget.currency)}` : "—"}</td>
                    <td className="p-2">{r.budget ? `${r.budget.confidence.level} (${r.budget.confidence.score})` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="لا يوجد منافسون لهذا العميل" description="أضف منافساً جديداً، أو عدّل منافساً موجوداً واختر هذا العميل." />
        )}
      </Card>

      {rows.length >= 2 ? (
        <Card title="الإعلانات النشطة لكل منافس" className="mb-6">
          <CompareBars data={rows.map((r) => ({ name: r.c.name, active: r.active }))} keys={[{ key: "active", label: "نشطة" }]} />
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {editable ? (
          <Card title="مولّد الأفكار الإعلانية">
            <p className="mb-3 text-xs leading-6 text-ink-400">أفكار ونصوص إعلانية بلهجة عراقية لـ «{client.name}»، مبنية على ما ينشره منافسوه فعلاً وما يغفلونه.</p>
            <IdeasRunner clientId={client.id} competitors={rows.map((r) => ({ id: r.c.id, name: r.c.name, ads: r.total }))} />
            {rows.length >= 2 ? (
              <div className="mt-4 border-t border-ink-800 pt-4">
                <Link href={`/compare?ids=${rows.slice(0, 8).map((r) => r.c.id).join(",")}`} className="btn-ghost">مقارنة منافسي العميل</Link>
              </div>
            ) : null}
          </Card>
        ) : null}
        <Card title="تحليلات العميل ومنافسيه">
          {analyses?.length ? (
            <ul className="divide-y divide-ink-800 text-sm">
              {analyses.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/analyses/${a.id}`} className="line-clamp-1 hover:text-gold-400">{a.title}</Link>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-ink-400">
                    <Badge tone={a.kind === "ideas" ? "gold" : "gray"}>{KIND_LABELS[a.kind as AnalysisKind]}</Badge>
                    {fmtDateTime(a.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-400">لا توجد تحليلات بعد.</p>}
        </Card>
      </div>
    </>
  );
}
