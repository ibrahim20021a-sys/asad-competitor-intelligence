import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

const bodySchema = z.object({
  role: z.enum(["admin", "analyst", "viewer"]).optional(),
  remove: z.boolean().optional(),
});

/** تغيير دور عضو في الفريق أو إزالته من مساحة العمل الحالية. */
export const PATCH = withAuth(
  ["admin"],
  async ({ user }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const input = bodySchema.parse(await readJson(req));
    const org = user.org!;
    if (id === user.id) throw new ApiError(422, "لا يمكنك تغيير دورك أو إزالة نفسك");
    const admin = createAdminClient();
    const { data: member } = await admin
      .from("organization_members")
      .select("role")
      .eq("org_id", org.id)
      .eq("user_id", id)
      .maybeSingle();
    if (!member) throw new ApiError(404, "العضو غير موجود في فريقك");

    if ((input.remove || (input.role && input.role !== "admin")) && member.role === "admin") {
      const { count } = await admin
        .from("organization_members")
        .select("user_id", { count: "exact", head: true })
        .eq("org_id", org.id)
        .eq("role", "admin");
      if ((count ?? 0) <= 1) throw new ApiError(422, "يجب أن يبقى مدير واحد على الأقل في الفريق");
    }

    if (input.remove) {
      await admin.from("organization_members").delete().eq("org_id", org.id).eq("user_id", id);
      await admin.from("profiles").update({ current_org_id: null }).eq("id", id).eq("current_org_id", org.id);
      await audit(user.id, "member.remove", "user", id, undefined, org.id);
    } else if (input.role) {
      await admin.from("organization_members").update({ role: input.role }).eq("org_id", org.id).eq("user_id", id);
      await audit(user.id, "member.role", "user", id, { role: input.role }, org.id);
    }
    return NextResponse.json({ ok: true });
  },
);
