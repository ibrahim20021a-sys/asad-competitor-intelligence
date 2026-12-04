import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { manualAdSchema } from "@/lib/validation";
import { adLibraryAdUrl } from "@/lib/meta/parse";
import { audit } from "@/lib/audit";

export const POST = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const input = manualAdSchema.parse(await readJson(req));
    const { data: comp } = await supabase.from("competitors").select("id").eq("id", id).maybeSingle();
    if (!comp) throw new ApiError(404, "المنافس غير موجود");
    const row = {
      ...input,
      competitor_id: id,
      source: "manual",
      library_url: input.library_url ?? (input.ad_archive_id ? adLibraryAdUrl(input.ad_archive_id) : null),
      created_by: user.id,
    };
    const { data, error } = await supabase.from("ads").insert(row).select("id").single();
    if (error) {
      if (error.code === "23505") throw new ApiError(409, "هذا الإعلان (نفس معرّف المكتبة) محفوظ مسبقاً لهذا المنافس");
      throw new Error("تعذّر حفظ الإعلان: " + error.message);
    }
    await audit(user.id, "ad.manual_create", "ad", data.id, { competitor_id: id });
    return NextResponse.json({ id: data.id }, { status: 201 });
  },
);
