import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasFeature } from "@/lib/plans";
import type { Organization } from "@/lib/types";
import { notify } from "@/lib/notifications-inapp";
import { ClientReportView } from "@/app/reports/_views/client";
import { CompetitorReportView } from "@/app/reports/_views/competitor";
import { AnalysisReportView } from "@/app/reports/_views/analysis";

export const metadata: Metadata = { title: "تقرير تحليل المنافسين", robots: { index: false, follow: false } };

/** صفحة عامة لتقرير مُشارَك برابط. لا تحتاج تسجيل دخول؛ كل الاستعلامات مقيّدة بمساحة صاحب الرابط. */
export default async function SharedReport({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();
  const admin = createAdminClient();
  const { data: share } = await admin.from("report_shares").select("*").eq("token", token).is("revoked_at", null).maybeSingle();
  if (!share) notFound();
  const { data: org } = await admin.from("organizations").select("*").eq("id", share.org_id).maybeSingle();
  if (!org || org.status === "suspended") notFound();
  if (share.kind === "client" && !hasFeature(org as Organization, "client_reports")) notFound();

  await admin.from("report_shares").update({ views: share.views + 1 }).eq("id", share.id);
  if (share.views === 0) {
    await notify(share.org_id, { kind: "share_view", title: "👀 انفتح رابط تقريرك لأول مرة", body: "عميلك شاف التقرير. وقت مناسب تتابع وياه.", dedupeKey: `share-view:${share.id}` });
  }
  const props = { db: admin, orgId: org.id as string, id: share.target_id as string, preparedBy: org.name as string, brand: { name: org.name as string, logoUrl: org.logo_url as string | null, color: org.brand_color as string | null }, shared: true };
  return (
    <main>
      {share.kind === "client" ? <ClientReportView {...props} /> : share.kind === "competitor" ? <CompetitorReportView {...props} /> : <AnalysisReportView {...props} />}
    </main>
  );
}
