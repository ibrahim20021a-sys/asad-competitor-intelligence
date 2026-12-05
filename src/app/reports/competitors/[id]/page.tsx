import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CompetitorReportView } from "@/app/reports/_views/competitor";

export default async function CompetitorReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  return (
    <CompetitorReportView db={await createClient()} orgId={user.org!.id} id={id} preparedBy={user.full_name ?? user.email ?? ""} brand={{ name: user.org!.name, logoUrl: user.org!.logo_url, color: user.org!.brand_color }} shared={false} />
  );
}
