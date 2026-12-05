import { PageHeader } from "@/components/ui";
import { LockedFeature } from "@/components/LockedFeature";
import { requireUser } from "@/lib/auth";
import { hasFeature } from "@/lib/plans";

export default async function ClientsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!hasFeature(user.org!, "clients")) {
    return (
      <div className="space-y-6">
        <PageHeader title="العملاء" subtitle="رتّب المنافسين حسب عملائك، ولكل عميل مقارنته وأفكاره وتقريره." />
        <LockedFeature feature="clients" />
      </div>
    );
  }
  return children;
}
