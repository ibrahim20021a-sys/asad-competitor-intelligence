import { notFound } from "next/navigation";
import { AnalysisRenderer } from "@/components/AnalysisRenderer";
import { ReportShell } from "@/app/reports/ReportShell";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import { KIND_LABELS, type Analysis } from "@/lib/types";

export default async function AnalysisReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("analyses").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as Analysis;
  const { data: clientRow } = a.client_id ? await supabase.from("clients").select("name").eq("id", a.client_id).maybeSingle() : { data: null };
  return (
    <ReportShell
      title={a.title}
      subtitle={`${KIND_LABELS[a.kind]} • تاريخ التحليل ${fmtDateTime(a.created_at)} • ${a.provider ?? ""} ${a.model ?? ""}`}
      backHref={`/analyses/${a.id}`}
      client={clientRow?.name ?? null}
      reportType={KIND_LABELS[a.kind]}
      preparedBy={user.full_name ?? user.email ?? ""}
    >
      <AnalysisRenderer analysis={a} />
    </ReportShell>
  );
}
