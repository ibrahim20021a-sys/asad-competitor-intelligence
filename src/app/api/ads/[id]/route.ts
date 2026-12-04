import { NextResponse } from "next/server";
import { ApiError, withAuth } from "@/lib/api";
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
