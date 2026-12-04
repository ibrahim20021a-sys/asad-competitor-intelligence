import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { updateUserSchema } from "@/lib/validation";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

export const PATCH = withAuth(
  ["admin"],
  async ({ user }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const input = updateUserSchema.parse(await readJson(req));
    if (id === user.id && (input.role && input.role !== "admin" || input.is_active === false)) {
      throw new ApiError(422, "لا يمكنك خفض صلاحيتك أو تعطيل حسابك بنفسك");
    }
    const admin = createAdminClient();
    if (input.role && input.role !== "admin") {
      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin")
        .eq("is_active", true)
        .neq("id", id);
      if (!count) throw new ApiError(422, "يجب أن يبقى مدير نشط واحد على الأقل");
    }
    const { data, error } = await admin.from("profiles").update(input).eq("id", id).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new ApiError(404, "المستخدم غير موجود");
    if (input.is_active === false) {
      // إنهاء الجلسات الفعّالة بحظر الحساب في Auth
      await admin.auth.admin.updateUserById(id, { ban_duration: "876000h" });
    } else if (input.is_active === true) {
      await admin.auth.admin.updateUserById(id, { ban_duration: "none" });
    }
    await audit(user.id, "user.update", "user", id, input);
    return NextResponse.json({ ok: true });
  },
);
