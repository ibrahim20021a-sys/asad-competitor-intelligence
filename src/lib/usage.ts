import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { ApiError } from "@/lib/api";
import { FEATURE_LABELS, hasFeature, minPlanFor, planOf, startOfMonthIso, type Feature } from "@/lib/plans";
import type { Organization } from "@/lib/types";

export interface Usage {
  competitors: number;
  aiAnalysesThisMonth: number;
  members: number;
}

/** الاستهلاك الحالي لمساحة العمل (عبر مفتاح الخدمة، مقيّد صراحة بـ org_id). */
export async function getUsage(orgId: string): Promise<Usage> {
  const admin = createAdminClient();
  const [c, a, m, st, au] = await Promise.all([
    admin.from("competitors").select("id", { count: "exact", head: true }).eq("org_id", orgId),
    admin
      .from("analyses")
      .select("id", { count: "exact", head: true })
      .eq("org_id", orgId)
      .neq("provider", "heuristic")
      .eq("status", "completed")
      .gte("created_at", startOfMonthIso()),
    admin.from("organization_members").select("user_id", { count: "exact", head: true }).eq("org_id", orgId),
    admin.from("studio_items").select("id", { count: "exact", head: true }).eq("org_id", orgId).gte("created_at", startOfMonthIso()),
    admin.from("ai_usage").select("id", { count: "exact", head: true }).eq("org_id", orgId).gte("created_at", startOfMonthIso()),
  ]);
  // أعمال الستوديو تُحسب ضمن رصيد الذكاء الاصطناعي الشهري
  return { competitors: c.count ?? 0, aiAnalysesThisMonth: (a.count ?? 0) + (st.count ?? 0) + (au.count ?? 0), members: m.count ?? 0 };
}

type Limit = "competitors" | "ai" | "members";

const MESSAGES: Record<Limit, (max: number, plan: string) => string> = {
  competitors: (max, plan) => `وصلت للحد الأقصى من المنافسين في باقة «${plan}» (${max}). رقِّ باقتك من صفحة «الاشتراك» أو احذف منافساً قديماً.`,
  ai: (max, plan) => `استهلكت تحليلات الذكاء الاصطناعي لهذا الشهر في باقة «${plan}» (${max}). تتجدد أول الشهر، أو رقِّ باقتك من صفحة «الاشتراك».`,
  members: (max, plan) => `وصلت للحد الأقصى من أعضاء الفريق في باقة «${plan}» (${max}). رقِّ باقتك من صفحة «الاشتراك».`,
};

export async function assertWithinLimit(org: Organization, limit: Limit, adding = 1): Promise<void> {
  const plan = planOf(org);
  const usage = await getUsage(org.id);
  const [used, max] =
    limit === "competitors"
      ? [usage.competitors, plan.competitors]
      : limit === "ai"
        ? [usage.aiAnalysesThisMonth, plan.aiAnalysesPerMonth]
        : [usage.members, plan.members];
  if (used + adding > max) throw new ApiError(402, MESSAGES[limit](max, plan.name), "plan_limit");
}

export function assertFeature(org: Organization, feature: Feature): void {
  if (!hasFeature(org, feature)) {
    throw new ApiError(
      402,
      `خدمة «${FEATURE_LABELS[feature]}» غير متوفرة في باقتك. متوفرة من باقة «${minPlanFor(feature).name}» — رقِّ باقتك من صفحة «الاشتراك».`,
      "feature_locked",
    );
  }
}

export type { SupabaseClient };

/** يسجّل استخداماً للذكاء الاصطناعي لا تُحفظ نتيجته (مثل رسالة للمساعد). */
export async function recordAiUsage(orgId: string, userId: string, kind: "assistant"): Promise<void> {
  await createAdminClient().from("ai_usage").insert({ org_id: orgId, user_id: userId, kind });
}
