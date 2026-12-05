import { NextResponse } from "next/server";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { assertWithinLimit, recordAiUsage } from "@/lib/usage";
import { getSettings } from "@/lib/settings";
import { AiError, completeJson, resolveAiConfig } from "@/lib/ai/provider";
import { ASSISTANT_SYSTEM, assistantReplySchema, assistantRequestSchema, buildContext, type CtxCompetitor } from "@/lib/ai/assistant";

export const maxDuration = 90;

/** المساعد الذكي: محادثة مبنية على بيانات مساحة العمل فقط. المحادثة لا تُحفظ على الخادم. */
export const POST = withAuth(["admin", "analyst", "viewer"], async ({ user, supabase }, req: Request) => {
  const org = user.org!;
  const { messages, competitorId } = assistantRequestSchema.parse(await readJson(req));
  if (messages[messages.length - 1].role !== "user") throw new ApiError(400, "آخر رسالة لازم تكون من المستخدم");
  await assertWithinLimit(org, "ai");

  const s = await getSettings(["ai_provider", "ai_model", "gemini_api_key", "anthropic_api_key", "openai_api_key"]);
  const cfg = resolveAiConfig(s);
  if (!cfg.apiKey) throw new ApiError(503, "الذكاء الاصطناعي غير مفعّل بعد. تواصل مع إدارة المنصة.");

  const [{ data: comps }, { data: ads }, { data: analyses }] = await Promise.all([
    supabase.from("competitors").select("id,name,industry").eq("status", "active").order("name").limit(60),
    supabase
      .from("ads")
      .select("competitor_id,start_date,stop_date,is_active,body,link_title")
      .order("start_date", { ascending: false, nullsFirst: false })
      .limit(3000),
    supabase.from("analyses").select("kind,title,created_at,result").eq("status", "completed").order("created_at", { ascending: false }).limit(8),
  ]);
  const list: CtxCompetitor[] = (comps ?? []).map((c) => ({ ...c, ads: (ads ?? []).filter((a) => a.competitor_id === c.id) }));
  const context = buildContext(list, analyses ?? [], competitorId ?? null);

  const convo = messages.map((m) => `${m.role === "user" ? "المستخدم" : "المساعد"}: ${m.content}`).join("\n\n");
  try {
    const r = await completeJson(
      { provider: cfg.provider, apiKey: cfg.apiKey, model: cfg.model, timeoutMs: 60_000 },
      ASSISTANT_SYSTEM,
      `# بيانات الحساب\n${list.length ? context : "لا يوجد منافسون مضافون بعد."}\n\n# المحادثة\n${convo}`,
      3000,
    );
    const reply = assistantReplySchema.parse(r.data);
    await recordAiUsage(org.id, user.id, "assistant");
    return NextResponse.json(reply);
  } catch (e) {
    if (e instanceof AiError) throw new ApiError(502, e.message, "ai_failed");
    throw e;
  }
});
