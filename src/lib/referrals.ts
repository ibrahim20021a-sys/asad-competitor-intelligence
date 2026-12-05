import "server-only";
import { randomInt } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { orgState } from "@/lib/plans";
import { audit } from "@/lib/audit";
import type { Organization } from "@/lib/types";
import { notify } from "@/lib/notifications-inapp";

export const REF_COOKIE = "asad_ref";
export const FRIEND_BONUS_DAYS = 7;
export const REFERRER_REWARD_DAYS = 30;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function normalizeCode(v: string | null | undefined): string | null {
  const c = (v ?? "").trim().toUpperCase();
  return /^[A-Z0-9]{5,12}$/.test(c) ? c : null;
}

/** يرجع كود الإحالة لمساحة العمل، وينشئه إن لم يوجد. */
export async function ensureReferralCode(orgId: string): Promise<string> {
  const admin = createAdminClient();
  const { data } = await admin.from("organizations").select("referral_code").eq("id", orgId).single();
  if (data?.referral_code) return data.referral_code;
  let lastError = "";
  for (let i = 0; i < 6; i++) {
    const code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
    const { error } = await admin.from("organizations").update({ referral_code: code }).eq("id", orgId).is("referral_code", null);
    if (error) lastError = error.message;
    // سواء نجح تحديثنا أو سبقنا طلب متزامن، نقرأ الكود الحالي
    const { data: again } = await admin.from("organizations").select("referral_code").eq("id", orgId).single();
    if (again?.referral_code) return again.referral_code;
    await new Promise((r) => setTimeout(r, 150 * (i + 1)));
  }
  console.error("ensureReferralCode failed", lastError);
  throw new Error("تعذّر إنشاء رابط الدعوة");
}

/** يجد مساحة العمل صاحبة الكود. */
export async function findReferrer(code: string | null): Promise<string | null> {
  const c = normalizeCode(code);
  if (!c) return null;
  const { data } = await createAdminClient().from("organizations").select("id").eq("referral_code", c).maybeSingle();
  return data?.id ?? null;
}

/**
 * عند أول تفعيل مدفوع لمساحة مُحالة: يكافئ صاحب الدعوة بـ 30 يوماً مرة واحدة.
 * يرجع true إن مُنحت المكافأة.
 */
export async function rewardReferrerIfDue(orgId: string, actorId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: org } = await admin.from("organizations").select("*").eq("id", orgId).single();
  if (!org?.referred_by || org.referral_rewarded_at || orgState(org as Organization) !== "active_paid") return false;
  // علّم أولاً (يمنع المكافأة المزدوجة عند طلبين متزامنين)
  const { data: marked } = await admin
    .from("organizations")
    .update({ referral_rewarded_at: new Date().toISOString() })
    .eq("id", orgId)
    .is("referral_rewarded_at", null)
    .select("id");
  if (!marked?.length) return false;

  const { data: ref } = await admin.from("organizations").select("*").eq("id", org.referred_by).single();
  if (!ref) return false;
  const now = Date.now();
  const add = REFERRER_REWARD_DAYS * 86_400_000;
  const patch: Record<string, string> = {};
  if (ref.plan === "trial") {
    const base = ref.trial_ends_at && new Date(ref.trial_ends_at).getTime() > now ? new Date(ref.trial_ends_at).getTime() : now;
    patch.trial_ends_at = new Date(base + add).toISOString();
  } else {
    const base = ref.paid_until && new Date(ref.paid_until).getTime() > now ? new Date(ref.paid_until).getTime() : now;
    patch.paid_until = new Date(base + add).toISOString();
  }
  await admin.from("organizations").update(patch).eq("id", ref.id);
  await audit(actorId, "referral.reward", "organization", ref.id, { from_org: orgId, days: REFERRER_REWARD_DAYS }, ref.id);
  await notify(ref.id, { kind: "referral", title: `🎁 صديقك اشترك! انضافلك ${REFERRER_REWARD_DAYS} يوم مجاناً`, href: "/subscription", dedupeKey: `referral-reward:${orgId}` });
  return true;
}
