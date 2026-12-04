import { notFound } from "next/navigation";
import { CompetitorForm } from "@/components/CompetitorForm";
import { PageHeader } from "@/components/ui";
import { DeleteButton } from "@/components/ActionButtons";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Competitor } from "@/lib/types";

export default async function EditCompetitor({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["admin", "analyst"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("competitors").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const c = data as Competitor;
  const { data: clients } = await supabase.from("clients").select("id,name").order("name");
  return (
    <>
      <PageHeader
        title={`تعديل: ${c.name}`}
        actions={
          user.role === "admin" ? (
            <DeleteButton url={`/api/competitors/${c.id}`} redirectTo="/competitors"
              confirmText={`حذف «${c.name}» نهائياً مع كل إعلاناته وسجلات الجلب؟ لا يمكن التراجع.`} label="حذف المنافس" />
          ) : null
        }
      />
      <CompetitorForm competitor={c} clients={clients ?? []} />
    </>
  );
}
