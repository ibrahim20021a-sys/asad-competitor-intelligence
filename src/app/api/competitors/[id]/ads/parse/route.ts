import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { completeJson, resolveAiConfig } from "@/lib/ai/provider";
import { extractStartDate, heuristicParse, labeledDate, PASTE_SYSTEM, splitByLibraryId, verifyAiPasted, type ParseOutcome } from "@/lib/ai/extract";

export const maxDuration = 60;

const bodySchema = z.object({
  source: z.enum(["meta", "tiktok"]).default("meta"),
  text: z.string().trim().min(20, "الصق نص صفحة المكتبة كاملاً (النص قصير جداً)").max(120_000, "النص طويل جداً؛ الصق 30 إعلاناً كحد أقصى في المرة"),
});

/** يحوّل نصاً منسوخاً من مكتبة الإعلانات إلى إعلانات مرشّحة للمعاينة (لا يحفظ شيئاً). */
export const POST = withAuth(
  ["admin", "analyst"],
  async ({ supabase }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { text, source } = bodySchema.parse(await readJson(req));
    const { data: comp } = await supabase.from("competitors").select("id").eq("id", id).maybeSingle();
    if (!comp) throw new ApiError(404, "المنافس غير موجود");

    const s = await getSettings(["ai_provider", "ai_model", "gemini_api_key", "anthropic_api_key", "openai_api_key"]);
    const cfg = resolveAiConfig(s);
    let outcome: ParseOutcome | null = null;
    let method: "ai" | "heuristic" = "heuristic";
    let note: string | null = null;

    if (cfg.apiKey) {
      try {
        const { data } = await completeJson(
          { provider: cfg.provider, apiKey: cfg.apiKey, model: cfg.model, timeoutMs: 45_000 },
          PASTE_SYSTEM,
          text,
          8000,
        );
        outcome = verifyAiPasted(text, data);
        method = "ai";
      } catch (e) {
        note = "تعذّر الاستخراج الذكي (" + (e as Error).message + ")، فاستُخدم الاستخراج التلقائي البسيط.";
      }
    } else {
      note = "لا يوجد مفتاح ذكاء اصطناعي؛ استُخدم الاستخراج التلقائي البسيط.";
    }

    if (!outcome || outcome.candidates.length === 0) {
      const h = heuristicParse(text);
      if (h.length) {
        outcome = { candidates: h, dropped: outcome?.dropped ?? [] };
        method = "heuristic";
      }
    }

    if (!outcome || outcome.candidates.length === 0) {
      throw new ApiError(
        422,
        "لم أجد إعلانات في النص. افتح صفحة المنافس في مكتبة الإعلانات، اضغط Ctrl+A ثم Ctrl+C (أو حدّد الكل ونسخ في الهاتف)، والصق هنا.",
      );
    }

    const { data: existing } = await supabase
      .from("ads")
      .select("ad_archive_id,is_active")
      .eq("competitor_id", id)
      .not("ad_archive_id", "is", null);
    const have = new Map((existing ?? []).map((r) => [r.ad_archive_id as string, r.is_active as boolean]));
    if (source === "tiktok") {
      // تواريخ وحالة تيك توك تُحسب حتمياً من النص (لا نعتمد على تفسير الذكاء الاصطناعي لترتيب اليوم/الشهر)
      const chunks = new Map(splitByLibraryId(text).map((x) => [x.id, x.chunk]));
      const now = Date.now();
      for (const c of outcome.candidates) {
        if (!c.platforms.includes("tiktok")) c.platforms = ["tiktok", ...c.platforms.filter((p) => p !== "facebook" && p !== "instagram")];
        const chunk = c.ad_archive_id ? chunks.get(c.ad_archive_id) : undefined;
        if (!chunk) continue;
        c.start_date = extractStartDate(chunk) ?? c.start_date;
        const last = labeledDate(chunk, "(?:Last shown|آخر ظهور)");
        if (last) c.is_active = now - new Date(last + "T23:59:59Z").getTime() <= 3 * 86_400_000;
      }
    }
    const candidates = outcome.candidates.map((c) => {
      const prev = c.ad_archive_id ? have.get(c.ad_archive_id) : undefined;
      const duplicate = prev !== undefined;
      return { ...c, duplicate, status_changed: duplicate && prev !== c.is_active };
    });

    return NextResponse.json({ method, note, candidates, dropped: outcome.dropped });
  },
);
