import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withPlatformAdmin } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { testMetaConnection } from "@/lib/meta/client";
import { completeJson, PROVIDER_LABELS, resolveAiConfig } from "@/lib/ai/provider";

export const POST = withPlatformAdmin(async (_ctx, req: Request) => {
  const { target } = z.object({ target: z.enum(["meta", "ai"]) }).parse(await readJson(req));
  const s = await getSettings([
    "meta_access_token",
    "meta_api_version",
    "ai_provider",
    "ai_model",
    "gemini_api_key",
    "anthropic_api_key",
    "openai_api_key",
  ]);
  try {
    if (target === "meta") {
      if (!s.meta_access_token) return NextResponse.json({ ok: false, message: "لم يُضبط Meta Access Token" });
      await testMetaConnection(s.meta_access_token, s.meta_api_version ?? "v26.0");
      return NextResponse.json({ ok: true, message: "الاتصال بـ Meta Ad Library API ناجح" });
    }
    const { provider, apiKey, model: chosen } = resolveAiConfig(s);
    if (!apiKey) return NextResponse.json({ ok: false, message: `لم يُضبط مفتاح ${PROVIDER_LABELS[provider]}` });
    const { model } = await completeJson(
      { provider, apiKey, model: chosen, timeoutMs: 30_000 },
      'أعد JSON فقط: {"ok": true}',
      "اختبار اتصال",
      50,
    );
    return NextResponse.json({ ok: true, message: `الاتصال ناجح (${provider} / ${model})` });
  } catch (e) {
    return NextResponse.json({ ok: false, message: (e as Error).message });
  }
});
