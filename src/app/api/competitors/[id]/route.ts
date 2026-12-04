import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { competitorInputSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const input = competitorInputSchema.parse(await readJson(req));
  const { data, error } = await supabase.from("competitors").update(input).eq("id", id).select("id");
  if (error) throw new Error("تعذّر التحديث: " + error.message);
  if (!data?.length) throw new ApiError(404, "المنافس غير موجود");
  await audit(user.id, "competitor.update", "competitor", id);
  return NextResponse.json({ id });
});

export const DELETE = withAuth(["admin"], async ({ user, supabase }, _req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { data, error } = await supabase.from("competitors").delete().eq("id", id).select("id,name");
  if (error) throw new Error("تعذّر الحذف: " + error.message);
  if (!data?.length) throw new ApiError(404, "المنافس غير موجود");
  await audit(user.id, "competitor.delete", "competitor", id, { name: data[0].name });
  return NextResponse.json({ ok: true });
});
