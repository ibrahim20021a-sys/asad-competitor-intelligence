import { requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";
import { LockedFeature } from "@/components/LockedFeature";
import { createClient } from "@/lib/supabase/server";
import { ClientReportView } from "@/app/reports/_views/client";

export default async function ClientReport({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!hasFeature(user.org!, "client_reports")) {
    return (
      <div className="mx-auto max-w-xl p-8">
        <LockedFeature feature="client_reports" text="تقرير جاهز للعميل بغلاف وهوية وملخص تنفيذي. متوفر في باقة" />
      </div>
    );
  }
  const { id } = await params;
  return (
    <ClientReportView db={await createClient()} orgId={user.org!.id} id={id} preparedBy={user.full_name ?? user.email ?? ""} brand={{ name: user.org!.name, logoUrl: user.org!.logo_url, color: user.org!.brand_color }} shared={false} />
  );
}
