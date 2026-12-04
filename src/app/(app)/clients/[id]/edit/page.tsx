import { notFound } from "next/navigation";
import { ClientForm } from "@/components/ClientForm";
import { DeleteButton } from "@/components/ActionButtons";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Client } from "@/lib/types";

export default async function EditClient({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["admin", "analyst"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const c = data as Client;
  return (
    <>
      <PageHeader
        title={`تعديل: ${c.name}`}
        actions={user.role === "admin" ? (
          <DeleteButton url={`/api/clients/${c.id}`} redirectTo="/clients" label="حذف العميل"
            confirmText={`حذف العميل «${c.name}»؟ منافسوه لن يُحذفوا وسيبقون بدون عميل.`} />
        ) : null}
      />
      <ClientForm client={c} />
    </>
  );
}
