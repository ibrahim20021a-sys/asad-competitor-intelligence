import "server-only";
import { gateway, generateImage } from "ai";
import { AiError, geminiGenerateImage } from "@/lib/ai/provider";

export const DEFAULT_IMAGE_MODEL = "bfl/flux-3.1-image";

/**
 * يولّد صورة إعلانية. الافتراضي عبر Vercel AI Gateway (يُدفع من رصيد Vercel، ويتصل تلقائياً على Vercel بدون مفتاح).
 * إن كان النموذج من Gemini ويوجد مفتاح Gemini، يُستخدم Gemini مباشرة.
 */
export async function generateAdImage(opts: {
  prompt: string;
  aspect: string;
  model?: string | null;
  geminiKey?: string | null;
}): Promise<{ mimeType: string; base64: string; model: string }> {
  const model = opts.model?.trim() || DEFAULT_IMAGE_MODEL;

  if (/^gemini/.test(model)) {
    if (!opts.geminiKey) throw new AiError("نموذج صور Gemini يحتاج مفتاح Gemini في إعدادات المنصة.", "missing_key");
    return geminiGenerateImage({ apiKey: opts.geminiKey, model, prompt: opts.prompt, aspectRatio: opts.aspect });
  }

  try {
    const { image } = await generateImage({
      model: gateway.imageModel(model),
      prompt: opts.prompt,
      aspectRatio: opts.aspect as `${number}:${number}`,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(90_000),
    });
    return { mimeType: image.mediaType || "image/png", base64: image.base64, model };
  } catch (e) {
    const err = e as { statusCode?: number; message?: string; name?: string };
    const msg = err.message ?? "";
    if (err.statusCode === 402 || /credit|balance|insufficient|payment|top.?up/i.test(msg)) {
      throw new AiError("رصيد توليد الصور خلص أو ما مشحون. اشحن رصيد AI Gateway من لوحة Vercel حتى يشتغل.", "billing_required");
    }
    if (err.statusCode === 401 || err.statusCode === 403 || /authenticat|oidc|api key/i.test(msg)) {
      throw new AiError("توليد الصور غير مربوط: فعّل AI Gateway في مشروع Vercel.", "auth");
    }
    if (err.statusCode === 429) throw new AiError("ضغط على خدمة الصور، حاول بعد دقيقة.", "rate_limited");
    if (/safety|moderat|content policy|blocked/i.test(msg)) throw new AiError("رفض النموذج الوصف لأسباب أمان المحتوى، جرّب وصفاً مختلفاً.", "blocked");
    throw new AiError("تعذّر توليد الصورة: " + msg.slice(0, 200), "provider_error");
  }
}

let cache: { at: number; ok: boolean } | null = null;

/** هل توليد الصور متاح الآن؟ (رصيد AI Gateway > 0، أو نموذج Gemini مع مفتاح). مخزّن 5 دقائق. */
export async function imagesAvailable(model?: string | null, geminiKey?: string | null): Promise<boolean> {
  const m = model?.trim() || DEFAULT_IMAGE_MODEL;
  if (/^gemini/.test(m)) return !!geminiKey;
  if (cache && Date.now() - cache.at < 5 * 60_000) return cache.ok;
  let ok = false;
  try {
    const c = await Promise.race([
      gateway.getCredits(),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000)),
    ]);
    ok = Number(c.balance) > 0.02;
  } catch {
    ok = false;
  }
  cache = { at: Date.now(), ok };
  return ok;
}
