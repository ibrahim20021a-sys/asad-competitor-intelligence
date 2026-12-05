import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertFeature, assertWithinLimit } from "@/lib/usage";
import { getSettings } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { AiError, completeJson, resolveAiConfig } from "@/lib/ai/provider";
import { generateAdImage, imagesAvailable } from "@/lib/ai/image";
import {
  briefSchema,
  calendarPrompt,
  calendarResultSchema,
  copyPrompt,
  copyResultSchema,
  imagePlanPrompt,
  imagePlanSchema,
  itemTitle,
  optionsSchema,
  videoPrompt,
  videoResultSchema,
} from "@/lib/ai/studio";

export const maxDuration = 120;

const bodySchema = z.object({
  tool: z.enum(["copy", "video", "image", "calendar"]),
  brief: briefSchema,
  options: optionsSchema.default({} as never),
  competitorId: z.uuid().optional().nullable(),
  clientId: z.uuid().optional().nullable(),
});

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

/** أعمال الستوديو: كاتب إعلانات، سيناريو فيديو، صورة إعلان، تقويم محتوى. */
export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  const org = user.org!;
  const { tool, brief, options, competitorId, clientId } = bodySchema.parse(await readJson(req));
  if (tool === "image") assertFeature(org, "images");
  if (clientId) assertFeature(org, "clients");
  await assertWithinLimit(org, "ai");

  const s = await getSettings(["ai_provider", "ai_model", "gemini_api_key", "anthropic_api_key", "openai_api_key", "image_model"]);
  const cfg = resolveAiConfig(s);
  if (!cfg.apiKey) throw new ApiError(503, "الذكاء الاصطناعي غير مفعّل بعد. تواصل مع إدارة المنصة.");
  if (tool === "image" && !(await imagesAvailable(s.image_model, s.gemini_api_key))) {
    throw new ApiError(503, "تصميم الصور يتفعّل قريباً. جرّب باقي أدوات الستوديو.", "images_unavailable");
  }
  const ai = { provider: cfg.provider, apiKey: cfg.apiKey, model: cfg.model, timeoutMs: 90_000 };

  // سياق المنافس (اختياري): آخر 8 إعلانات بنص
  let competitor: string | null = null;
  if (competitorId && (tool === "copy" || tool === "video")) {
    const { data: ads } = await supabase
      .from("ads")
      .select("body,link_title")
      .eq("competitor_id", competitorId)
      .not("body", "is", null)
      .order("start_date", { ascending: false, nullsFirst: false })
      .limit(8);
    competitor = (ads ?? []).map((a, i) => `${i + 1}. ${[a.link_title, a.body].filter(Boolean).join(" — ").slice(0, 300)}`).join("\n") || null;
  }

  let output: unknown;
  let model: string = cfg.model ?? cfg.provider;
  let imagePath: string | null = null;
  let titleExtra = "";

  try {
    if (tool === "copy") {
      const p = copyPrompt(brief, options, competitor);
      const r = await completeJson(ai, p.system, p.user, p.maxTokens);
      output = copyResultSchema.parse(r.data);
      model = r.model;
      if (!(output as { variants: unknown[] }).variants.length) throw new AiError("لم تُرجع النتيجة نسخاً إعلانية، حاول مرة ثانية", "bad_json");
    } else if (tool === "video") {
      const p = videoPrompt(brief, options, competitor);
      const r = await completeJson(ai, p.system, p.user, p.maxTokens);
      output = videoResultSchema.parse(r.data);
      model = r.model;
      titleExtra = `${options.duration} ثانية`;
    } else if (tool === "calendar") {
      const d = options.month ? new Date(`${options.month}-01T00:00:00Z`) : new Date();
      const label = `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
      const p = calendarPrompt(brief, options, label);
      const r = await completeJson(ai, p.system, p.user, p.maxTokens);
      output = calendarResultSchema.parse(r.data);
      model = r.model;
      titleExtra = label;
    } else {
      const p = imagePlanPrompt(brief, options);
      const r = await completeJson(ai, p.system, p.user, p.maxTokens);
      const plan = imagePlanSchema.parse(r.data);
      const img = await generateAdImage({
        prompt: `${plan.prompt_en}\n\nAbsolutely no text, letters, words, watermarks or logos in the image.`,
        aspect: options.aspect,
        model: s.image_model,
        geminiKey: s.gemini_api_key,
      });
      const ext = img.mimeType.includes("jpeg") ? "jpg" : img.mimeType.includes("webp") ? "webp" : "png";
      imagePath = `${org.id}/studio/${crypto.randomUUID()}.${ext}`;
      const admin = createAdminClient();
      const { error: upErr } = await admin.storage
        .from("ad-creatives")
        .upload(imagePath, Buffer.from(img.base64, "base64"), { contentType: img.mimeType, upsert: false });
      if (upErr) throw new ApiError(500, "تعذّر حفظ الصورة: " + upErr.message);
      const { data: pub } = admin.storage.from("ad-creatives").getPublicUrl(imagePath);
      output = { ...plan, image_url: pub.publicUrl, aspect: options.aspect };
      model = img.model;
      titleExtra = options.aspect;
    }
  } catch (e) {
    if (e instanceof AiError) {
      throw new ApiError(e.code === "billing_required" ? 402 : 502, e.message, e.code === "billing_required" ? "billing_required" : "ai_failed");
    }
    throw e;
  }

  const { data: item, error } = await supabase
    .from("studio_items")
    .insert({
      tool,
      client_id: clientId ?? null,
      title: itemTitle(tool, brief, titleExtra),
      input: { brief, options, competitorId: competitorId ?? null },
      output,
      image_path: imagePath,
      provider: tool === "image" ? (model.startsWith("gemini") ? "gemini" : "ai-gateway") : cfg.provider,
      model,
      created_by: user.id,
    })
    .select("id,tool,title,input,output,created_at,client_id")
    .single();
  if (error || !item) throw new ApiError(500, "تعذّر حفظ النتيجة: " + (error?.message ?? ""));
  await audit(user.id, "studio.create", "studio_item", item.id, { tool }, org.id);
  return NextResponse.json(item, { status: 201 });
});
