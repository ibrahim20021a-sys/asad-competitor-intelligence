import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { BrandingForm } from "@/components/BrandingForm";
import { LockedFeature } from "@/components/LockedFeature";
import { requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";

export const metadata: Metadata = { title: "هوية الوكالة" };

export default async function BrandingPage() {
  const user = await requireUser(["admin"]);
  const org = user.org!;
  return (
    <div className="space-y-6">
      <PageHeader title="هوية الوكالة 🎨" subtitle="شعارك ولونك على كل التقارير وروابط المشاركة — عميلك يشوف وكالتك، مو إحنا." />
      {hasFeature(org, "client_reports") ? (
        <BrandingForm name={org.name} logoUrl={org.logo_url ?? null} color={org.brand_color ?? null} />
      ) : (
        <LockedFeature feature="client_reports" text="شعارك وألوانك على التقارير متوفرة في باقة" />
      )}
    </div>
  );
}
