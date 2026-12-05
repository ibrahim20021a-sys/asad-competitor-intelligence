import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface InAppNotification {
  id: number;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  created_at: string;
}

/** يضيف إشعاراً لكل أعضاء مساحة العمل. dedupeKey يمنع التكرار. لا يرمي أخطاء. */
export async function notify(
  orgId: string,
  n: { kind: string; title: string; body?: string | null; href?: string | null; dedupeKey?: string | null },
): Promise<void> {
  try {
    await createAdminClient()
      .from("notifications")
      .insert({ org_id: orgId, kind: n.kind, title: n.title.slice(0, 200), body: n.body?.slice(0, 500) ?? null, href: n.href ?? null, dedupe_key: n.dedupeKey ?? null });
  } catch {
    /* أفضل جهد */
  }
}

export async function listNotifications(orgId: string, userId: string): Promise<{ items: InAppNotification[]; unread: number; readAt: string | null }> {
  const admin = createAdminClient();
  const [{ data: items }, { data: prof }] = await Promise.all([
    admin.from("notifications").select("id,kind,title,body,href,created_at").eq("org_id", orgId).order("created_at", { ascending: false }).limit(20),
    admin.from("profiles").select("notifications_read_at").eq("id", userId).maybeSingle(),
  ]);
  const readAt = (prof?.notifications_read_at as string | null) ?? null;
  const list = (items ?? []) as InAppNotification[];
  const unread = list.filter((n) => !readAt || n.created_at > readAt).length;
  return { items: list, unread, readAt };
}
