import Link from "next/link";
import type { Metadata } from "next";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { requireUser, canEdit } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDate } from "@/lib/format";
import type { Competitor } from "@/lib/types";

export const metadata: Metadata = { title: "المنافسون" };

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (m) => "\\" + m);
}

export default async function CompetitorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; industry?: string; status?: string; client?: string }>;
}) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = sp.status === "archived" ? "archived" : sp.status === "all" ? "all" : "active";
  const supabase = await createClient();

  let query = supabase.from("competitors").select("*").order("name");
  if (status !== "all") query = query.eq("status", status);
  if (q) query = query.ilike("name", `%${escapeLike(q)}%`);
  if (sp.industry) query = query.eq("industry", sp.industry);
  if (sp.client === "none") query = query.is("client_id", null);
  else if (sp.client && /^[0-9a-f-]{36}$/i.test(sp.client)) query = query.eq("client_id", sp.client);
  const [{ data, error }, { data: allInd }, { data: ads }, { data: clientRows }] = await Promise.all([
    query,
    supabase.from("competitors").select("industry").not("industry", "is", null),
    supabase.from("ads").select("competitor_id,is_active").limit(10000),
    supabase.from("clients").select("id,name").order("name"),
  ]);
  const clientName = new Map((clientRows ?? []).map((c) => [c.id, c.name]));
  const competitors = (data ?? []) as Competitor[];
  const industries = [...new Set((allInd ?? []).map((r) => r.industry as string))].sort();
  const counts = new Map<string, { total: number; active: number }>();
  for (const a of ads ?? []) {
    const c = counts.get(a.competitor_id) ?? { total: 0, active: 0 };
    c.total++;
    if (a.is_active) c.active++;
    counts.set(a.competitor_id, c);
  }

  return (
    <>
      <PageHeader
        title="المنافسون"
        subtitle={`${competitors.length} منافس`}
        actions={canEdit(user.role) ? <Link href="/competitors/new" className="btn-gold">+ إضافة منافس</Link> : null}
      />
      <form className="card mb-4 grid gap-3 sm:grid-cols-5" role="search">
        <input name="q" defaultValue={q} placeholder="ابحث بالاسم…" className="input sm:col-span-2" />
        <select name="client" defaultValue={sp.client ?? ""} className="input">
          <option value="">كل العملاء</option>
          <option value="none">بدون عميل</option>
          {(clientRows ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="industry" defaultValue={sp.industry ?? ""} className="input">
          <option value="">كل القطاعات</option>
          {industries.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
        <div className="flex gap-2">
          <select name="status" defaultValue={status} className="input">
            <option value="active">النشطون</option>
            <option value="archived">المؤرشفون</option>
            <option value="all">الكل</option>
          </select>
          <button className="btn-gold">بحث</button>
        </div>
      </form>
      {error ? <p className="text-red-400">{error.message}</p> : null}
      {competitors.length === 0 ? (
        <EmptyState title="لا نتائج" description={q ? "جرّب كلمة بحث أخرى." : "أضف منافسك الأول."} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {competitors.map((c) => {
            const n = counts.get(c.id) ?? { total: 0, active: 0 };
            return (
              <Link key={c.id} href={`/competitors/${c.id}`} className="card block transition hover:border-gold-700">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-100">{c.name}</div>
                    <div className="text-xs text-ink-400">{c.industry ?? "بدون قطاع"} • {c.country}</div>
                    {c.client_id && clientName.get(c.client_id) ? <div className="mt-1 text-xs text-gold-500">منافس لـ {clientName.get(c.client_id)}</div> : null}
                  </div>
                  {c.status === "archived" ? <Badge>مؤرشف</Badge> : null}
                </div>
                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  <Badge tone="green">{n.active} نشط</Badge>
                  <Badge>{n.total} إجمالي</Badge>
                  {c.meta_page_ids.length ? <Badge tone="gold">{c.meta_page_ids.length} صفحة Meta</Badge> : <Badge tone="red">بلا رقم صفحة</Badge>}
                </div>
                <div className="mt-3 text-xs text-ink-400">آخر جلب: {fmtDate(c.last_fetched_at)}</div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
