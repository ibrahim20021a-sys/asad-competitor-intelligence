import { NextResponse } from "next/server";
import { ApiError, withAuth } from "@/lib/api";
import { audit } from "@/lib/audit";

export const DELETE = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, _req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { data, error } = await supabase.from("analyses").delete().eq("id", id).select("id");
    if (error) throw new Error(error.message);
    if (!data?.length) throw new ApiError(404, "التحليل غير موجود أو لا تملك صلاحية حذفه");
    await audit(user.id, "analysis.delete", "analysis", id);
    return NextResponse.json({ ok: true });
  },
);
