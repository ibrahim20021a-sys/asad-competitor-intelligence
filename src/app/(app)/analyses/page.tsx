import Link from "next/link";
import type { Metadata } from "next";
import { Badge, EmptyState, PageHeader, Pagination } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import { KIND_LABELS, type AnalysisKind } from "@/lib/types";

export const metadata: Metadata = { title: "سجل التحليلات" };
const PAGE_SIZE = 20;

export default async function AnalysesPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; competitor?: string; q?: string; status?: string; page?: string }>;
}) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const supabase = await createClient();
  let query = supabase
    .from("analyses")
    .select("id,kind,title,status,provider,model,competitor_ids,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (sp.kind && sp.kind in KIND_LABELS) query = query.eq("kind", sp.kind);
  if (sp.status === "failed" || sp.status === "completed") query = query.eq("status", sp.status);
  if (sp.competitor && /^[0-9a-f-]{36}$/i.test(sp.competitor)) query = query.contains("competitor_ids", [sp.competitor]);
  const q = (sp.q ?? "").replace(/[\\%_]/g, "").trim().slice(0, 100);
  if (q) query = query.ilike("title", `%${q}%`);

  const [{ data, count }, { data: comps }] = await Promise.all([
    query,
    supabase.from("competitors").select("id,name").order("name"),
  ]);
  const pageCount = Math.ceil((count ?? 0) / PAGE_SIZE);
  const qs = (p: number) =>
    `/analyses?${new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]).toString()}`;

  return (
    <>
      <PageHeader title="سجل التحليلات" subtitle={`${count ?? 0} تحليل`} />
      <form className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" role="search">
        <input name="q" defaultValue={sp.q} placeholder="بحث في العنوان…" className="input lg:col-span-2" />
        <select name="kind" defaultValue={sp.kind ?? ""} className="input">
          <option value="">كل الأنواع</option>
          {Object.entries(KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select name="competitor" defaultValue={sp.competitor ?? ""} className="input">
          <option value="">كل المنافسين</option>
          {(comps ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="flex gap-2">
          <select name="status" defaultValue={sp.status ?? ""} className="input">
            <option value="">كل الحالات</option>
            <option value="completed">مكتمل</option>
            <option value="failed">فشل</option>
          </select>
          <button className="btn-gold">تطبيق</button>
        </div>
      </form>
      {data?.length ? (
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-ink-700 text-xs text-ink-400">
              <tr>
                <th className="p-3 text-right">التحليل</th>
                <th className="p-3 text-right">النوع</th>
                <th className="p-3 text-right">المحرّك</th>
                <th className="p-3 text-right">التاريخ</th>
              </tr>
            </thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.id} className="border-b border-ink-800 last:border-0 hover:bg-ink-800/50">
                  <td className="p-3">
                    <Link href={`/analyses/${a.id}`} className="font-medium hover:text-gold-400">{a.title}</Link>
                    {a.status === "failed" ? <Badge tone="red">فشل</Badge> : null}
                  </td>
                  <td className="p-3 text-ink-300">{KIND_LABELS[a.kind as AnalysisKind]}</td>
                  <td className="p-3 font-mono text-xs text-ink-400" dir="ltr">{a.provider}{a.model ? ` / ${a.model}` : ""}</td>
                  <td className="p-3 text-ink-400">{fmtDateTime(a.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="لا توجد تحليلات" description="شغّل تحليلاً من صفحة أي منافس أو من صفحة المقارنة." />
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={qs} />
    </>
  );
}
