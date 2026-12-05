import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AssistantChat } from "@/components/AssistantChat";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "المساعد الذكي" };

export default async function AssistantPage() {
  await requireUser();
  const supabase = await createClient();
  const [{ data: comps }, { count }] = await Promise.all([
    supabase.from("competitors").select("id,name").eq("status", "active").order("name"),
    supabase.from("ads").select("id", { count: "exact", head: true }),
  ]);
  return (
    <div>
      <PageHeader title="المساعد الذكي 🤖" subtitle="احچي وياه عن منافسيك وإعلاناتهم، ويجاوبك من بياناتك الحقيقية." />
      <AssistantChat competitors={comps ?? []} hasData={(comps?.length ?? 0) > 0 && (count ?? 0) > 0} />
    </div>
  );
}
