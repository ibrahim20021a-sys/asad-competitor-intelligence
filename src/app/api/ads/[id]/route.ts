import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { audit } from "@/lib/audit";

export const DELETE = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, _req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { data, error } = await supabase.from("ads").delete().eq("id", id).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new ApiError(404, "الإعلان غير موجود");
    await audit(user.id, "ad.delete", "ad", id);
    return NextResponse.json({ ok: true });
  },
);

/** إيقاف إعلان (يُسجَّل تاريخ الإيقاف لتتبّع التغيّرات) أو إعادة تفعيله. */
export const PATCH = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { is_active } = z.object({ is_active: z.boolean() }).parse(await readJson(req));
    const patch = is_active ? { is_active: true, stop_date: null } : { is_active: false, stop_date: new Date().toISOString() };
    const { data, error } = await supabase.from("ads").update(patch).eq("id", id).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new ApiError(404, "الإعلان غير موجود");
    await audit(user.id, is_active ? "ad.reactivate" : "ad.stop", "ad", id);
    return NextResponse.json({ ok: true });
  },
);
