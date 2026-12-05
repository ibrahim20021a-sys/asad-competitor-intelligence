import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AppRole, CurrentUser, Organization } from "@/lib/types";

/**
 * المستخدم الحالي مع مساحة عمله ودوره فيها، أو null. يُخزَّن لكل طلب.
 * إن لم تكن له مساحة حالية وله عضوية في مساحة، تُختار تلقائياً.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,is_active,created_at,current_org_id,is_platform_admin")
    .eq("id", userId)
    .maybeSingle();
  if (!profile || !profile.is_active) return null;

  const { data: memberships } = await supabase
    .from("organization_members")
    .select("org_id,role")
    .eq("user_id", userId);
  let orgId = profile.current_org_id as string | null;
  let membership = (memberships ?? []).find((m) => m.org_id === orgId);
  if (!membership && memberships?.length) {
    membership = memberships[0];
    orgId = membership.org_id;
    await createAdminClient().from("profiles").update({ current_org_id: orgId }).eq("id", userId);
  }

  let org: Organization | null = null;
  if (membership && orgId) {
    const { data } = await supabase
      .from("organizations")
      .select("id,name,plan,status,trial_ends_at,paid_until,contact_phone,created_at,logo_url,brand_color")
      .eq("id", orgId)
      .maybeSingle();
    org = (data as Organization) ?? null;
  }

  return {
    ...profile,
    current_org_id: org ? orgId : null,
    role: (membership?.role as AppRole) ?? "viewer",
    is_platform_admin: !!profile.is_platform_admin,
    org,
  } as CurrentUser;
});

export async function requireUser(roles?: AppRole[], opts: { allowNoOrg?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.org && !opts.allowNoOrg) redirect("/no-workspace");
  if (roles && !roles.includes(user.role)) redirect("/dashboard?denied=1");
  return user;
}

export async function requirePlatformAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.is_platform_admin) redirect("/dashboard?denied=1");
  return user;
}

export function canEdit(role: AppRole): boolean {
  return role === "admin" || role === "analyst";
}
