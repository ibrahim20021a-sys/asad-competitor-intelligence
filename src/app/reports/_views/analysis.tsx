import { notFound } from "next/navigation";
import { AnalysisRenderer } from "@/components/AnalysisRenderer";
import { ReportShell } from "@/app/reports/ReportShell";
import type { ReportViewProps } from "@/app/reports/_views/types";
import { fmtDateTime } from "@/lib/format";
import { KIND_LABELS, type Analysis } from "@/lib/types";

export async function AnalysisReportView({ db, orgId, id, preparedBy, brand, shared }: ReportViewProps) {
  const { data } = await db.from("analyses").select("*").eq("id", id).eq("org_id", orgId).maybeSingle();
  if (!data) notFound();
  const a = data as Analysis;
  const { data: clientRow } = a.client_id ? await db.from("clients").select("name").eq("id", a.client_id).eq("org_id", orgId).maybeSingle() : { data: null };
  return (
    <ReportShell
      title={a.title}
      subtitle={`${KIND_LABELS[a.kind]} • تاريخ التحليل ${fmtDateTime(a.created_at)} • ${a.provider ?? ""} ${a.model ?? ""}`}
      backHref={shared ? undefined : `/analyses/${a.id}`}
      client={clientRow?.name ?? null}
      reportType={KIND_LABELS[a.kind]}
      preparedBy={preparedBy}
      brand={brand}
      share={shared ? undefined : { kind: "analysis", targetId: id }}
    >
      <AnalysisRenderer analysis={a} />
    </ReportShell>
  );
}
