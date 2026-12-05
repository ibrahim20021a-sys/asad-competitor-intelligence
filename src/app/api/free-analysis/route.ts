import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { completeJson, resolveAiConfig } from "@/lib/ai/provider";
import { FREE_SYSTEM, freeResultSchema } from "@/lib/ai/free-tool";
import { clientIp, countEvents, logEvent, makeLimiter } from "@/lib/events";

export const maxDuration = 60;

const schema = z.object({
  text: z.string().trim().min(60, "الصق نص إعلان واحد على الأقل (60 حرفاً فأكثر). / Paste at least one ad (60+ characters).").max(8000, "النص طويل؛ الصق أول 8000 حرف فقط."),
  website: z.string().max(0).optional(), // فخ للبوتات
  lang: z.enum(["ar", "en"]).default("ar"),
});

const perHour = makeLimiter(3, 60 * 60 * 1000);
const perDay = makeLimiter(8, 24 * 60 * 60 * 1000);
const DAILY_CAP = 300;

/** الأداة المجانية بالصفحة الرئيسية: تحليل سريع بدون تسجيل. النص لا يُحفظ. */
export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => {
      throw new ApiError(400, "طلب غير صالح");
    });
    const input = schema.parse(raw);
    const ip = clientIp(req);
    if (perHour(ip) || perDay(ip)) {
      throw new ApiError(429, "جربت الأداة عدة مرات. سجّل مجاناً وكمّل بدون حدود خلال التجربة.", "free_limit");
    }
    const since = new Date(Date.now() - 86_400_000).toISOString();
    if ((await countEvents("free_tool_run", since)) >= DAILY_CAP) {
      throw new ApiError(429, "الأداة المجانية مزدحمة اليوم. سجّل مجاناً وجرّب التحليل الكامل.", "free_cap");
    }
    const s = await getSettings(["ai_provider", "ai_model", "gemini_api_key", "anthropic_api_key", "openai_api_key"]);
    const cfg = resolveAiConfig(s);
    if (!cfg.apiKey) throw new ApiError(503, "التحليل غير متاح حالياً. حاول لاحقاً.");

    const { data } = await completeJson(
      { provider: cfg.provider, apiKey: cfg.apiKey, model: cfg.model, timeoutMs: 40_000 },
      input.lang === "en" ? `${FREE_SYSTEM}\n6. Write every field in clear English (the sample idea too).` : FREE_SYSTEM,
      `نص الإعلانات:\n"""\n${input.text}\n"""`,
      3000,
      [2500],
    );
    const result = freeResultSchema.parse(data);
    await logEvent("free_tool_run");
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof z.ZodError && e.issues[0]?.path[0] === "text") {
      return NextResponse.json({ error: e.issues[0].message }, { status: 422 });
    }
    if (e instanceof Error && !(e instanceof ApiError) && !(e instanceof z.ZodError)) {
      console.error("free-analysis", e);
      return NextResponse.json({ error: "تعذّر التحليل الآن (الخدمة مزدحمة). حاول بعد دقيقة." }, { status: 502 });
    }
    return errorResponse(e);
  }
}
