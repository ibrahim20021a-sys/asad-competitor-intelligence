import Link from "next/link";
import type { Metadata } from "next";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";

export const metadata: Metadata = { title: "العملاء" };

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireUser();
  const { status } = await searchParams;
  const supabase = await createClient();
  let q = supabase.from("clients").select("*").order("name");
  if (status !== "all") q = q.eq("status", status === "archived" ? "archived" : "active");
  const [{ data }, { data: comps }, { data: ads }] = await Promise.all([
    q,
    supabase.from("competitors").select("id,client_id").not("client_id", "is", null),
    supabase.from("ads").select("competitor_id,is_active").limit(10000),
  ]);
  const clients = (data ?? []) as Client[];
  const compOf = new Map<string, string[]>();
  for (const c of comps ?? []) compOf.set(c.client_id as string, [...(compOf.get(c.client_id as string) ?? []), c.id]);
  const activeAds = new Map<string, number>();
  for (const a of ads ?? []) if (a.is_active) activeAds.set(a.competitor_id, (activeAds.get(a.competitor_id) ?? 0) + 1);

  return (
    <>
      <PageHeader
        title="العملاء"
        subtitle="كل عميل من عملاء اصعد ومنافسوه في مساحة واحدة"
        actions={canEdit(user.role) ? <Link href="/clients/new" className="btn-gold">+ إضافة عميل</Link> : null}
      />
      {clients.length === 0 ? (
        <EmptyState
          title="لا يوجد عملاء بعد"
          description="أضف عميلاً، ثم اربط به منافسيه لتحصل على مقارنة وأفكار إعلانية وتقرير خاص به."
          action={canEdit(user.role) ? <Link href="/clients/new" className="btn-gold">إضافة أول عميل</Link> : null}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clients.map((c) => {
            const ids = compOf.get(c.id) ?? [];
            const act = ids.reduce((s, id) => s + (activeAds.get(id) ?? 0), 0);
            return (
              <Link key={c.id} href={`/clients/${c.id}`} className="card block transition hover:border-gold-700">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-ink-100">{c.name}</div>
                    <div className="text-xs text-ink-400">{c.industry ?? "بدون قطاع"}</div>
                  </div>
                  {c.status === "archived" ? <Badge>مؤرشف</Badge> : null}
                </div>
                <div className="mt-4 flex gap-2 text-xs">
                  <Badge tone="gold">{ids.length} منافس</Badge>
                  <Badge tone="green">{act} إعلان نشط لديهم</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
