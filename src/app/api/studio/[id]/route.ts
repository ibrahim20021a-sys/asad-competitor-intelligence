import { NextResponse } from "next/server";
import { ApiError, withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = withAuth(
  ["admin", "analyst"],
  async ({ supabase }, _req: Request, ctx: Ctx) => {
    const { id } = await ctx.params;
    const { data: item } = await supabase.from("studio_items").select("id,image_path").eq("id", id).maybeSingle();
    if (!item) throw new ApiError(404, "العمل غير موجود");
    const { error, count } = await supabase.from("studio_items").delete({ count: "exact" }).eq("id", id);
    if (error || !count) throw new ApiError(403, "لا تملك صلاحية حذف هذا العمل");
    if (item.image_path) await createAdminClient().storage.from("ad-creatives").remove([item.image_path]);
    return NextResponse.json({ ok: true });
  },
  { allowExpired: true },
);
