import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { AnalysisRenderer } from "@/components/AnalysisRenderer";
import { DeleteButton } from "@/components/ActionButtons";
import { Badge, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import { KIND_LABELS, type Analysis } from "@/lib/types";

export default async function AnalysisPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("analyses").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as Analysis;
  const { data: comps } = await supabase.from("competitors").select("id,name").in("id", a.competitor_ids);
  const canDelete = user.role === "admin" || a.created_by === user.id;

  return (
    <>
      <PageHeader
        title={a.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone="gold">{KIND_LABELS[a.kind]}</Badge>
            <span>{fmtDateTime(a.created_at)}</span>
            <span className="font-mono text-xs" dir="ltr">{a.provider}{a.model ? ` / ${a.model}` : ""}</span>
            {(comps ?? []).map((c) => (
              <Link key={c.id} href={`/competitors/${c.id}`} className="text-gold-400 hover:underline">{c.name}</Link>
            ))}
          </span>
        }
        actions={
          <>
            {a.status === "completed" ? (
              <Link href={`/reports/analyses/${a.id}`} className="btn-ghost"><FileText className="h-4 w-4" /> تقرير PDF</Link>
            ) : null}
            {canDelete ? <DeleteButton url={`/api/analyses/${a.id}`} redirectTo="/analyses" confirmText="حذف هذا التحليل؟" /> : null}
          </>
        }
      />
      <AnalysisRenderer analysis={a} />
    </>
  );
}
