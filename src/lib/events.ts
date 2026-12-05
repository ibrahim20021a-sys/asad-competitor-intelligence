import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type SiteEvent = "landing_view" | "signup_view" | "free_tool_run" | "free_tool_cta";
export const SITE_EVENTS: SiteEvent[] = ["landing_view", "signup_view", "free_tool_run", "free_tool_cta"];

/** تسجيل حدث (أفضل جهد — لا يُفشل الطلب). */
export async function logEvent(kind: SiteEvent): Promise<void> {
  try {
    await createAdminClient().from("site_events").insert({ kind });
  } catch {
    /* تجاهل */
  }
}

export async function countEvents(kind: SiteEvent, sinceIso: string): Promise<number> {
  const { count } = await createAdminClient()
    .from("site_events")
    .select("id", { count: "exact", head: true })
    .eq("kind", kind)
    .gte("created_at", sinceIso);
  return count ?? 0;
}

/** حد بسيط لكل IP داخل نفس النسخة. */
export function makeLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (ip: string): boolean => {
    const now = Date.now();
    const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    list.push(now);
    hits.set(ip, list);
    if (hits.size > 5000) hits.clear();
    return list.length > max;
  };
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}
