import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { adLibraryAdUrl } from "@/lib/meta/parse";
import { audit } from "@/lib/audit";

const adSchema = z.object({
  ad_archive_id: z.string().regex(/^\d{6,25}$/).nullable(),
  body: z.string().trim().min(3).max(5000),
  link_title: z.string().trim().max(300).nullable().optional(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  is_active: z.boolean(),
  platforms: z.array(z.enum(["facebook", "instagram", "messenger", "audience_network", "threads", "whatsapp", "tiktok"])).max(7),
});

const bodySchema = z.object({ ads: z.array(adSchema).min(1, "اختر إعلاناً واحداً على الأقل").max(60) });

export const POST = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { ads } = bodySchema.parse(await readJson(req));
    const { data: comp } = await supabase.from("competitors").select("id").eq("id", id).maybeSingle();
    if (!comp) throw new ApiError(404, "المنافس غير موجود");

    const rows = ads.map((a) => ({
      competitor_id: id,
      source: "manual",
      entry_method: "bulk_paste",
      ad_archive_id: a.ad_archive_id,
      body: a.body,
      link_title: a.link_title ?? null,
      start_date: a.start_date ? new Date(a.start_date + "T00:00:00Z").toISOString() : null,
      is_active: a.is_active,
      platforms: a.platforms,
      library_url: a.ad_archive_id ? adLibraryAdUrl(a.ad_archive_id) : null,
      manual_note: "لصق جماعي من مكتبة الإعلانات",
      created_by: user.id,
    }));
    const withId = rows.filter((r) => r.ad_archive_id);
    const withoutId = rows.filter((r) => !r.ad_archive_id);

    let inserted = 0;
    let statusUpdated = 0;
    if (withId.length) {
      // إعلانات محفوظة مسبقاً: لا تُكرَّر، لكن تُحدَّث حالتها إذا تغيّرت (لتتبّع التوقف/العودة)
      const { data: existing, error: exErr } = await supabase
        .from("ads")
        .select("id,ad_archive_id,is_active")
        .eq("competitor_id", id)
        .in("ad_archive_id", withId.map((r) => r.ad_archive_id as string));
      if (exErr) throw new Error(exErr.message);
      const byId = new Map((existing ?? []).map((e) => [e.ad_archive_id as string, e]));
      const fresh = withId.filter((r) => !byId.has(r.ad_archive_id as string));
      for (const r of withId) {
        const e = byId.get(r.ad_archive_id as string);
        if (e && e.is_active !== r.is_active) {
          const patch = r.is_active ? { is_active: true, stop_date: null } : { is_active: false, stop_date: new Date().toISOString() };
          const { error } = await supabase.from("ads").update(patch).eq("id", e.id);
          if (!error) statusUpdated++;
        }
      }
      if (fresh.length) {
        const { data, error } = await supabase
          .from("ads")
          .upsert(fresh, { onConflict: "competitor_id,ad_archive_id", ignoreDuplicates: true })
          .select("id");
        if (error) throw new Error("تعذّر الحفظ: " + error.message);
        inserted += data?.length ?? 0;
      }
    }
    if (withoutId.length) {
      const { data, error } = await supabase.from("ads").insert(withoutId).select("id");
      if (error) throw new Error("تعذّر الحفظ: " + error.message);
      inserted += data?.length ?? 0;
    }
    await audit(user.id, "ad.bulk_paste", "competitor", id, { requested: rows.length, inserted, statusUpdated });
    return NextResponse.json({ inserted, skipped: rows.length - inserted, statusUpdated }, { status: 201 });
  },
);
