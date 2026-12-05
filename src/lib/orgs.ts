import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { TRIAL_DAYS } from "@/lib/plans";
import { FRIEND_BONUS_DAYS } from "@/lib/referrals";
import { audit } from "@/lib/audit";

/** ينشئ مساحة عمل بتجربة مجانية ويجعل المستخدم مديرها. يرجع معرّف المساحة. */
export async function createTrialOrg(opts: {
  userId: string;
  company: string;
  phone: string | null;
  fullName?: string | null;
  source: "signup" | "onboarding";
  referredBy?: string | null;
}): Promise<string> {
  const admin = createAdminClient();
  const { data: org, error } = await admin
    .from("organizations")
    .insert({
      name: opts.company,
      plan: "trial",
      trial_ends_at: new Date(Date.now() + (TRIAL_DAYS + (opts.referredBy ? FRIEND_BONUS_DAYS : 0)) * 86_400_000).toISOString(),
      referred_by: opts.referredBy ?? null,
      contact_phone: opts.phone,
      created_by: opts.userId,
    })
    .select("id")
    .single();
  if (error || !org) throw new Error("تعذّر إنشاء مساحة العمل");
  await admin.from("organization_members").insert({ org_id: org.id, user_id: opts.userId, role: "admin" });
  const patch: Record<string, unknown> = { current_org_id: org.id };
  if (opts.fullName) patch.full_name = opts.fullName;
  await admin.from("profiles").update(patch).eq("id", opts.userId);
  await audit(opts.userId, "org.signup", "organization", org.id, { company: opts.company, source: opts.source, referred: !!opts.referredBy }, org.id);
  return org.id;
}

/** هل أنشأ هذا المستخدم مساحة عمل من قبل؟ (تجربة مجانية واحدة لكل حساب) */
export async function hasCreatedOrg(userId: string): Promise<boolean> {
  const { count } = await createAdminClient()
    .from("organizations")
    .select("id", { count: "exact", head: true })
    .eq("created_by", userId);
  return (count ?? 0) > 0;
}
