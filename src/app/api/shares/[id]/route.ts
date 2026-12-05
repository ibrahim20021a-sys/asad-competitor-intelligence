import { NextResponse } from "next/server";
import { ApiError, withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit } from "@/lib/audit";

/** إيقاف رابط مشاركة (يتوقف فوراً لكل من عنده الرابط). */
export const DELETE = withAuth(
  ["admin", "analyst"],
  async ({ user }, _req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { data, error } = await createAdminClient()
      .from("report_shares")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("org_id", user.org!.id)
      .is("revoked_at", null)
      .select("id");
    if (error || !data?.length) throw new ApiError(404, "الرابط غير موجود");
    await audit(user.id, "share.revoke", "report_share", id, undefined, user.org!.id);
    return NextResponse.json({ ok: true });
  },
  { allowExpired: true },
);
