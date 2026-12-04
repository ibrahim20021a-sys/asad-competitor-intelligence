import type { Metadata } from "next";
import { AdCard } from "@/components/AdCard";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PLATFORM_LABELS } from "@/lib/format";
import type { Ad } from "@/lib/types";

export const metadata: Metadata = { title: "الإعلانات" };
const PAGE_SIZE = 24;

type SP = { q?: string; competitor?: string; source?: string; status?: string; platform?: string; from?: string; to?: string; page?: string };

export default async function AdsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  // إزالة المحارف ذات المعنى في صيغة فلاتر PostgREST
  const q = (sp.q ?? "").replace(/[,()"'\\%_*]/g, " ").trim().slice(0, 100);
  const supabase = await createClient();

  let query = supabase.from("ads").select("*", { count: "exact" });
  if (q) query = query.or(`body.ilike.*${q}*,link_title.ilike.*${q}*,page_name.ilike.*${q}*`);
  if (sp.competitor && /^[0-9a-f-]{36}$/i.test(sp.competitor)) query = query.eq("competitor_id", sp.competitor);
  if (sp.source === "manual" || sp.source === "meta_ad_library") query = query.eq("source", sp.source);
  if (sp.status === "active") query = query.eq("is_active", true);
  if (sp.status === "inactive") query = query.eq("is_active", false);
  if (sp.platform && PLATFORM_LABELS[sp.platform]) query = query.contains("platforms", [sp.platform]);
  if (sp.from && !Number.isNaN(Date.parse(sp.from))) query = query.gte("start_date", new Date(sp.from).toISOString());
  if (sp.to && !Number.isNaN(Date.parse(sp.to))) query = query.lte("start_date", new Date(sp.to + "T23:59:59Z").toISOString());
  query = query.order("start_date", { ascending: false, nullsFirst: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const [{ data, count, error }, { data: comps }] = await Promise.all([
    query,
    supabase.from("competitors").select("id,name").order("name"),
  ]);
  const ads = (data ?? []) as Ad[];
  const names = new Map((comps ?? []).map((c) => [c.id, c.name]));
  const pageCount = Math.ceil((count ?? 0) / PAGE_SIZE);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries({ ...sp, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `/ads?${u.toString()}`;
  };

  return (
    <>
      <PageHeader title="الإعلانات" subtitle={`${count ?? 0} نتيجة`} />
      <form className="card mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="search">
        <input name="q" defaultValue={sp.q} placeholder="بحث في النص والعنوان واسم الصفحة…" className="input lg:col-span-2" />
        <select name="competitor" defaultValue={sp.competitor ?? ""} className="input">
          <option value="">كل المنافسين</option>
          {(comps ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input">
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="inactive">متوقف</option>
        </select>
        <select name="source" defaultValue={sp.source ?? ""} className="input">
          <option value="">كل المصادر</option>
          <option value="meta_ad_library">Meta API</option>
          <option value="manual">إدخال يدوي</option>
        </select>
        <select name="platform" defaultValue={sp.platform ?? ""} className="input">
          <option value="">كل المنصات</option>
          {Object.entries(PLATFORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <div className="flex items-center gap-2"><span className="text-xs text-ink-400">من</span><input type="date" name="from" defaultValue={sp.from} className="input" /></div>
        <div className="flex items-center gap-2"><span className="text-xs text-ink-400">إلى</span><input type="date" name="to" defaultValue={sp.to} className="input" /></div>
        <div className="flex gap-2 lg:col-span-4">
          <button className="btn-gold">تطبيق</button>
          <a href="/ads" className="btn-ghost">مسح الفلاتر</a>
        </div>
      </form>
      {error ? <p className="mb-4 text-sm text-red-400">{error.message}</p> : null}
      {ads.length ? (
        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {ads.map((a) => <AdCard key={a.id} ad={a} canEdit={canEdit(user.role)} competitorName={names.get(a.competitor_id)} />)}
        </div>
      ) : (
        <EmptyState title="لا توجد إعلانات مطابقة" />
      )}
      <Pagination page={page} pageCount={pageCount} hrefFor={qs} />
    </>
  );
}
