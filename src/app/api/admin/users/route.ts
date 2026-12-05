import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { createUserSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertWithinLimit } from "@/lib/usage";
import { audit } from "@/lib/audit";

/** إضافة عضو لفريق مساحة العمل الحالية (حساب جديد، أو ربط حساب موجود بالبريد نفسه). */
export const POST = withAuth(["admin"], async ({ user }, req: Request) => {
  const input = createUserSchema.parse(await readJson(req));
  const org = user.org!;
  await assertWithinLimit(org, "members");
  const admin = createAdminClient();

  const email = input.email.toLowerCase();
  const { data: existing } = await admin.from("profiles").select("id").ilike("email", email).maybeSingle();
  let userId = existing?.id as string | undefined;

  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.full_name },
    });
    if (error) throw new Error("تعذّر إنشاء الحساب: " + error.message);
    userId = data.user.id;
    await admin.from("profiles").update({ full_name: input.full_name, current_org_id: org.id }).eq("id", userId);
  } else {
    const { data: already } = await admin
      .from("organization_members")
      .select("user_id")
      .eq("org_id", org.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (already) throw new ApiError(409, "هذا البريد عضو في فريقك مسبقاً");
  }

  const { error: mErr } = await admin.from("organization_members").insert({ org_id: org.id, user_id: userId, role: input.role });
  if (mErr) throw new Error("تعذّر إضافة العضو: " + mErr.message);
  await admin.from("profiles").update({ current_org_id: org.id }).eq("id", userId).is("current_org_id", null);
  await audit(user.id, "member.add", "user", userId, { email, role: input.role, existing: !!existing }, org.id);
  return NextResponse.json({ id: userId, existing: !!existing }, { status: 201 });
});
