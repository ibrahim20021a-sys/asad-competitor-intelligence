import type { Metadata } from "next";
import { CompetitorForm } from "@/components/CompetitorForm";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "إضافة منافس" };

export default async function NewCompetitor({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  await requireUser(["admin", "analyst"]);
  const { client } = await searchParams;
  const supabase = await createClient();
  const { data: clients } = await supabase.from("clients").select("id,name").eq("status", "active").order("name");
  return (
    <>
      <PageHeader title="إضافة منافس" subtitle="روابط الحسابات العامة ورقم الصفحة في مكتبة إعلانات Meta" />
      <CompetitorForm clients={clients ?? []} defaultClientId={client} />
    </>
  );
}
