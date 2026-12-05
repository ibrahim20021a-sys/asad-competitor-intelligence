import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withPlatformAdmin } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";
import { rewardReferrerIfDue } from "@/lib/referrals";
import { notify } from "@/lib/notifications-inapp";
import { PLANS, planOf } from "@/lib/plans";
import { fmtDate } from "@/lib/format";

const bodySchema = z.object({
  plan: z.enum(["trial", "starter", "pro", "agency"]).optional(),
  extendDays: z.number().int().min(1).max(400).optional(),
  extendTrialDays: z.number().int().min(1).max(60).optional(),
  status: z.enum(["active", "suspended"]).optional(),
  cancelPaid: z.boolean().optional(),
});

/** تفعيل/تمديد/إيقاف اشتراك مساحة عمل — لمالك المنصة فقط. */
export const PATCH = withPlatformAdmin(async ({ user }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const input = bodySchema.parse(await readJson(req));
  const admin = createAdminClient();
  const { data: org } = await admin.from("organizations").select("*").eq("id", id).maybeSingle();
  if (!org) throw new ApiError(404, "مساحة العمل غير موجودة");

  const patch: Record<string, unknown> = {};
  if (input.plan) patch.plan = input.plan;
  if (input.status) patch.status = input.status;
  if (input.extendDays) {
    const base = org.paid_until && new Date(org.paid_until) > new Date() ? new Date(org.paid_until) : new Date();
    patch.paid_until = new Date(base.getTime() + input.extendDays * 86_400_000).toISOString();
    if (!input.plan && org.plan === "trial") patch.plan = "starter";
  }
  if (input.extendTrialDays) {
    const base = org.trial_ends_at && new Date(org.trial_ends_at) > new Date() ? new Date(org.trial_ends_at) : new Date();
    patch.trial_ends_at = new Date(base.getTime() + input.extendTrialDays * 86_400_000).toISOString();
  }
  if (input.cancelPaid) patch.paid_until = null;
  if (Object.keys(patch).length === 0) throw new ApiError(422, "لا يوجد تغيير");

  const { error } = await admin.from("organizations").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  await audit(user.id, "platform.org_update", "organization", id, patch, id);
  if (input.extendDays && patch.paid_until) {
    const planName = PLANS[(patch.plan as keyof typeof PLANS) ?? planOf(org).id]?.name ?? "";
    await notify(id, { kind: "plan", title: `✅ تم تفعيل باقة «${planName}»`, body: `اشتراكك فعّال لحد ${fmtDate(patch.paid_until as string)}. شكراً لثقتك!`, href: "/subscription" });
  }
  if (input.extendTrialDays) {
    await notify(id, { kind: "trial", title: `⏳ انضافلك ${input.extendTrialDays} أيام على التجربة`, href: "/subscription" });
  }
  const rewarded = await rewardReferrerIfDue(id, user.id);
  return NextResponse.json({ ok: true, referralRewarded: rewarded });
});
