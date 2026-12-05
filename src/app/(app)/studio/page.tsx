import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { StudioClient, type StudioItem } from "@/components/studio/StudioClient";
import { canEdit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getUsage } from "@/lib/usage";
import { hasFeature, planOf } from "@/lib/plans";
import { imagesAvailable } from "@/lib/ai/image";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "ستوديو الذكاء الاصطناعي" };

export default async function StudioPage() {
  const user = await requireUser();
  const org = user.org!;
  const supabase = await createClient();
  const canClients = hasFeature(org, "clients");
  const [{ data: items }, { data: comps }, { data: clients }, usage] = await Promise.all([
    supabase.from("studio_items").select("id,tool,title,input,output,created_at,client_id").order("created_at", { ascending: false }).limit(30),
    supabase.from("competitors").select("id,name").eq("status", "active").order("name"),
    canClients ? supabase.from("clients").select("id,name,industry,brief").eq("status", "active").order("name") : Promise.resolve({ data: [] }),
    getUsage(org.id),
  ]);
  const st = await getSettings(["image_model", "gemini_api_key"]);
  const imagesReady = await imagesAvailable(st.image_model, st.gemini_api_key);

  return (
    <div>
      <PageHeader
        title="ستوديو الذكاء الاصطناعي ✨"
        subtitle="اكتب إعلاناتك، سيناريوهات الريلز، صور الإعلانات، وخطة محتوى الشهر — بلهجتك وبدقائق."
      />
      <StudioClient
        canEdit={canEdit(user.role)}
        canImages={hasFeature(org, "images")}
        imagesReady={imagesReady}
        canClients={canClients}
        competitors={comps ?? []}
        clients={clients ?? []}
        initialItems={(items ?? []) as StudioItem[]}
        usage={{ used: usage.aiAnalysesThisMonth, max: planOf(org).aiAnalysesPerMonth }}
      />
    </div>
  );
}
