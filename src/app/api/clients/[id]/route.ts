import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { clientInputSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { assertFeature } from "@/lib/usage";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request, ctx: Ctx) => {
  assertFeature(user.org!, "clients");
  const { id } = await ctx.params;
  const input = clientInputSchema.parse(await readJson(req));
  const { data, error } = await supabase.from("clients").update(input).eq("id", id).select("id");
  if (error) throw new Error("تعذّر التحديث: " + error.message);
  if (!data?.length) throw new ApiError(404, "العميل غير موجود");
  await audit(user.id, "client.update", "client", id);
  return NextResponse.json({ id });
});

/** حذف العميل لا يحذف منافسيه: يبقون بدون عميل. */
export const DELETE = withAuth(["admin"], async ({ user, supabase }, _req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const { data, error } = await supabase.from("clients").delete().eq("id", id).select("id,name");
  if (error) throw new Error("تعذّر الحذف: " + error.message);
  if (!data?.length) throw new ApiError(404, "العميل غير موجود");
  await audit(user.id, "client.delete", "client", id, { name: data[0].name });
  return NextResponse.json({ ok: true });
});
