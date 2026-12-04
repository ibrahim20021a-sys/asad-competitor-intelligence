import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withAuth } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { testMetaConnection } from "@/lib/meta/client";
import { completeJson } from "@/lib/ai/provider";

export const POST = withAuth(["admin"], async (_ctx, req: Request) => {
  const { target } = z.object({ target: z.enum(["meta", "ai"]) }).parse(await readJson(req));
  const s = await getSettings([
    "meta_access_token",
    "meta_api_version",
    "ai_provider",
    "ai_model",
    "anthropic_api_key",
    "openai_api_key",
  ]);
  try {
    if (target === "meta") {
      if (!s.meta_access_token) return NextResponse.json({ ok: false, message: "لم يُضبط Meta Access Token" });
      await testMetaConnection(s.meta_access_token, s.meta_api_version ?? "v26.0");
      return NextResponse.json({ ok: true, message: "الاتصال بـ Meta Ad Library API ناجح" });
    }
    const provider = s.ai_provider === "openai" ? "openai" : "anthropic";
    const apiKey = provider === "openai" ? s.openai_api_key : s.anthropic_api_key;
    if (!apiKey) return NextResponse.json({ ok: false, message: `لم يُضبط مفتاح ${provider}` });
    const { model } = await completeJson(
      { provider, apiKey, model: s.ai_model, timeoutMs: 30_000 },
      'أعد JSON فقط: {"ok": true}',
      "اختبار اتصال",
      50,
    );
    return NextResponse.json({ ok: true, message: `الاتصال ناجح (${provider} / ${model})` });
  } catch (e) {
    return NextResponse.json({ ok: false, message: (e as Error).message });
  }
});
