import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { createUserSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

export const POST = withAuth(["admin"], async ({ user }, req: Request) => {
  const input = createUserSchema.parse(await readJson(req));
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: input.full_name },
    app_metadata: { role: input.role },
  });
  if (error) {
    if (/already/i.test(error.message)) throw new ApiError(409, "هذا البريد مسجّل مسبقاً");
    throw new Error("تعذّر إنشاء المستخدم: " + error.message);
  }
  // ضمان الدور حتى لو كان المستخدم الأول (المشغّل يجعله admin)
  await admin.from("profiles").update({ role: input.role, full_name: input.full_name }).eq("id", data.user.id);
  await audit(user.id, "user.create", "user", data.user.id, { email: input.email, role: input.role });
  return NextResponse.json({ id: data.user.id }, { status: 201 });
});
