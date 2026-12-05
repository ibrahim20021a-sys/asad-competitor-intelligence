import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * تسجيل حدث في سجل التدقيق ضمن مساحة عمل الفاعل. لا يُفشل العملية الأصلية إن تعذّر التسجيل.
 * orgId اختياري؛ إن لم يُمرَّر يُقرأ من مساحة الفاعل الحالية.
 */
export async function audit(
  actorId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  details?: Record<string, unknown>,
  orgId?: string | null,
) {
  try {
    const admin = createAdminClient();
    let org = orgId ?? null;
    if (!org && actorId) {
      const { data } = await admin.from("profiles").select("current_org_id").eq("id", actorId).maybeSingle();
      org = (data?.current_org_id as string | null) ?? null;
    }
    await admin.from("audit_log").insert({
      actor_id: actorId,
      org_id: org,
      action,
      entity: entity ?? null,
      entity_id: entityId ?? null,
      details: details ?? null,
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
