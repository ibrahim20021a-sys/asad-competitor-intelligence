import { NextResponse } from "next/server";
import { ApiError, withAuth } from "@/lib/api";
import { runFetchAds } from "@/lib/services/fetch-ads";
import { audit } from "@/lib/audit";
import type { Competitor } from "@/lib/types";

export const maxDuration = 60;

export const POST = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, _req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { data, error } = await supabase.from("competitors").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new ApiError(404, "المنافس غير موجود");
    const run = await runFetchAds(supabase, user, data as Competitor);
    await audit(user.id, "ads.fetch", "competitor", id, { status: run.status, found: run.ads_found });
    return NextResponse.json({ run });
  },
);
