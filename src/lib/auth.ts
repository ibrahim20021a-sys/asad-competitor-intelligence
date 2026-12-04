import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/lib/types";

/** المستخدم الحالي مع ملفه الشخصي، أو null. يُخزَّن لكل طلب. */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id,email,full_name,role,is_active,created_at")
    .eq("id", userId)
    .maybeSingle();
  if (!data || !data.is_active) return null;
  return data as Profile;
});

export async function requireUser(roles?: AppRole[]): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/dashboard?denied=1");
  return user;
}

export function canEdit(role: AppRole): boolean {
  return role === "admin" || role === "analyst";
}
