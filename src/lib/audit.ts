import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** تسجيل حدث في سجل التدقيق. لا يُفشل العملية الأصلية إن تعذّر التسجيل. */
export async function audit(
  actorId: string | null,
  action: string,
  entity?: string,
  entityId?: string,
  details?: Record<string, unknown>,
) {
  try {
    const admin = createAdminClient();
    await admin.from("audit_log").insert({
      actor_id: actorId,
      action,
      entity: entity ?? null,
      entity_id: entityId ?? null,
      details: details ?? null,
    });
  } catch (e) {
    console.error("audit failed", e);
  }
}
