/**
 * طبقة مزوّد الذكاء الاصطناعي (Gemini أو Anthropic أو OpenAI) عبر REST مباشرة.
 * تعيد JSON مُحلَّلاً. التحقق من البنية يتم في schemas.ts.
 */

export type AiProvider = "gemini" | "anthropic" | "openai";

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export const DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: "gemini-3.5-flash-lite",
  anthropic: "claude-sonnet-5-5",
  openai: "gpt-5",
};

export class AiError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

/** يستخرج كائن JSON من نص قد يحتوي على أسوار ``` أو كلام إضافي. */
export function extractJson(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end <= start) throw new AiError("لم يُرجع النموذج JSON صالحاً", "bad_json");
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {
      throw new AiError("لم يُرجع النموذج JSON صالحاً", "bad_json");
    }
  }
}

async function withTimeout<T>(ms: number, fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fn(ctrl.signal);
  } catch (e) {
    if ((e as Error).name === "AbortError") throw new AiError("انتهت مهلة طلب الذكاء الاصطناعي", "timeout");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

function httpError(provider: string, status: number, body: unknown): AiError {
  const msg =
    (body as { error?: { message?: string } })?.error?.message ?? `HTTP ${status}`;
  if (status === 401 || status === 403) return new AiError(`مفتاح ${provider} غير صالح أو بلا صلاحية`, "auth");
  if (status === 429) return new AiError(`تم تجاوز حد الطلبات لدى ${provider}، حاول لاحقاً`, "rate_limited");
  if (status === 503 || status === 502 || status === 500 || status === 529) {
    return new AiError(`خدمة ${provider} مزدحمة مؤقتاً، حاول بعد دقيقة`, "overloaded");
  }
  if (status === 404) return new AiError(`النموذج غير موجود لدى ${provider}: ${msg}`, "model_not_found");
  return new AiError(`خطأ من ${provider}: ${msg}`, "provider_error");
}

async function completeJsonOnce(
  cfg: AiConfig,
  system: string,
  user: string,
  maxTokens = 4096,
): Promise<{ data: unknown; model: string }> {
  if (!cfg.apiKey) throw new AiError("لم يُضبط مفتاح API لمزوّد الذكاء الاصطناعي", "missing_key");
  const f = cfg.fetchImpl ?? fetch;
  const model = cfg.model || DEFAULT_MODELS[cfg.provider];
  const timeout = cfg.timeoutMs ?? 120_000;

  if (cfg.provider === "gemini") {
    return withTimeout(timeout, async (signal) => {
      const res = await f(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          signal,
          headers: { "content-type": "application/json", "x-goog-api-key": cfg.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: { responseMimeType: "application/json", maxOutputTokens: Math.max(maxTokens, 1024) },
          }),
        },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (body as { error?: { message?: string; status?: string } }).error;
        if (res.status === 400 && /API key/i.test(msg?.message ?? "")) {
          throw new AiError("مفتاح Gemini غير صالح", "auth");
        }
        throw httpError("Gemini", res.status, body);
      }
      const cand = (body as { candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[] })
        .candidates?.[0];
      const text = (cand?.content?.parts ?? []).map((p) => p.text ?? "").join("");
      if (!text) {
        const blocked = (body as { promptFeedback?: { blockReason?: string } }).promptFeedback?.blockReason;
        throw new AiError(blocked ? `رفض Gemini الطلب (${blocked})` : "لم يُرجع Gemini أي نص", "empty");
      }
      return { data: extractJson(text), model };
    });
  }

  if (cfg.provider === "anthropic") {
    return withTimeout(timeout, async (signal) => {
      const res = await f("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal,
        headers: {
          "content-type": "application/json",
          "x-api-key": cfg.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          system,
          messages: [{ role: "user", content: user }],
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw httpError("Anthropic", res.status, body);
      const text = ((body as { content?: { type: string; text?: string }[] }).content ?? [])
        .filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("");
      return { data: extractJson(text), model };
    });
  }

  if (cfg.provider === "openai") {
    return withTimeout(timeout, async (signal) => {
      const res = await f("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal,
        headers: { "content-type": "application/json", authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({
          model,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw httpError("OpenAI", res.status, body);
      const text =
        (body as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message
          ?.content ?? "";
      return { data: extractJson(text), model };
    });
  }

  throw new AiError("مزوّد غير مدعوم", "bad_provider");
}

export const PROVIDER_LABELS: Record<AiProvider, string> = {
  gemini: "Gemini",
  anthropic: "Anthropic",
  openai: "OpenAI",
};

/** يختار المزوّد ومفتاحه من الإعدادات. الافتراضي Gemini (فئة مجانية). */
export function resolveAiConfig(s: Record<string, string | null>): {
  provider: AiProvider;
  apiKey: string | null;
  model: string | null;
} {
  const provider: AiProvider =
    s.ai_provider === "openai" ? "openai" : s.ai_provider === "anthropic" ? "anthropic" : "gemini";
  const apiKey =
    provider === "openai" ? s.openai_api_key : provider === "anthropic" ? s.anthropic_api_key : s.gemini_api_key;
  // اسم نموذج من مزوّد آخر لا يصلح، فنتجاهله ونستخدم الافتراضي
  const m = s.ai_model?.trim() || null;
  const matches =
    !m ||
    (provider === "gemini" && m.startsWith("gemini")) ||
    (provider === "anthropic" && m.startsWith("claude")) ||
    (provider === "openai" && !m.startsWith("gemini") && !m.startsWith("claude"));
  return { provider, apiKey: apiKey ?? null, model: matches ? m : null };
}

const RETRYABLE = new Set(["overloaded", "rate_limited", "timeout", "bad_json"]);

/**
 * طلب JSON مع إعادة محاولة تلقائية عند الازدحام المؤقت أو تجاوز الحد (شائع في الفئات المجانية).
 * محاولتان إضافيتان بانتظار متزايد.
 */
export async function completeJson(
  cfg: AiConfig,
  system: string,
  user: string,
  maxTokens = 4096,
  retryDelaysMs: number[] = [3000, 8000],
): Promise<{ data: unknown; model: string }> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retryDelaysMs.length; attempt++) {
    try {
      return await completeJsonOnce(cfg, system, user, maxTokens);
    } catch (e) {
      lastErr = e;
      const retryable = e instanceof AiError && RETRYABLE.has(e.code);
      if (!retryable || attempt === retryDelaysMs.length) throw e;
      await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
    }
  }
  throw lastErr;
}

/** يقرأ صورة عبر Gemini (متعدد الوسائط) ويعيد JSON. مع إعادة محاولة عند الازدحام. */
export async function geminiVisionJson(opts: {
  apiKey: string;
  model?: string | null;
  system: string;
  prompt: string;
  image: { mimeType: string; base64: string };
  fetchImpl?: typeof fetch;
  retryDelaysMs?: number[];
}): Promise<{ data: unknown; model: string }> {
  const f = opts.fetchImpl ?? fetch;
  const model = opts.model?.startsWith("gemini") ? opts.model : DEFAULT_MODELS.gemini;
  if (!opts.apiKey) throw new AiError("لم يُضبط مفتاح Gemini (مطلوب لقراءة الصور)", "missing_key");
  const once = () =>
    withTimeout(90_000, async (signal) => {
      const res = await f(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          signal,
          headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: opts.system }] },
            contents: [
              {
                role: "user",
                parts: [
                  { inline_data: { mime_type: opts.image.mimeType, data: opts.image.base64 } },
                  { text: opts.prompt },
                ],
              },
            ],
            generationConfig: { responseMimeType: "application/json", maxOutputTokens: 4096 },
          }),
        },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (body as { error?: { message?: string } }).error?.message ?? "";
        if (res.status === 400 && /API key/i.test(msg)) throw new AiError("مفتاح Gemini غير صالح", "auth");
        throw httpError("Gemini", res.status, body);
      }
      const text = (
        (body as { candidates?: { content?: { parts?: { text?: string }[] } }[] }).candidates?.[0]?.content
          ?.parts ?? []
      )
        .map((p) => p.text ?? "")
        .join("");
      if (!text) throw new AiError("لم يتمكن Gemini من قراءة الصورة", "empty");
      return { data: extractJson(text), model };
    });
  const delays = opts.retryDelaysMs ?? [3000, 8000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await once();
    } catch (e) {
      if (!(e instanceof AiError && RETRYABLE.has(e.code)) || attempt >= delays.length) throw e;
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
}

/** يولّد صورة عبر نموذج صور Gemini ("Nano Banana"). يرجع بيانات الصورة base64. */
export async function geminiGenerateImage(opts: {
  apiKey: string;
  model?: string | null;
  prompt: string;
  aspectRatio?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<{ mimeType: string; base64: string; model: string }> {
  const f = opts.fetchImpl ?? fetch;
  const model = opts.model?.trim() || "gemini-3.1-flash-image";
  return withTimeout(opts.timeoutMs ?? 90_000, async (signal) => {
    const res = await f(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        signal,
        headers: { "content-type": "application/json", "x-goog-api-key": opts.apiKey },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
          generationConfig: {
            responseModalities: ["IMAGE"],
            ...(opts.aspectRatio ? { imageConfig: { aspectRatio: opts.aspectRatio } } : {}),
          },
        }),
      },
    );
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (body as { error?: { message?: string } }).error?.message ?? "";
      if (res.status === 429 && /limit:\s*0|free.?tier|billing/i.test(msg)) {
        throw new AiError("توليد الصور غير متاح بمفتاح Gemini المجاني. فعّل الدفع (Billing) على مشروع Google لمفتاحك حتى يشتغل.", "billing_required");
      }
      if (res.status === 400 && /API key/i.test(msg)) throw new AiError("مفتاح Gemini غير صالح", "auth");
      throw httpError("Gemini", res.status, body);
    }
    type Part = { inlineData?: { mimeType?: string; data?: string }; text?: string };
    const parts = ((body as { candidates?: { content?: { parts?: Part[] } }[] }).candidates?.[0]?.content?.parts ?? []) as Part[];
    const img = parts.find((p) => p.inlineData?.data);
    if (!img?.inlineData?.data) {
      const blocked = (body as { promptFeedback?: { blockReason?: string } }).promptFeedback?.blockReason;
      throw new AiError(blocked ? `رفض النموذج الطلب (${blocked})` : "لم يُرجع النموذج صورة، جرّب وصفاً مختلفاً", "empty");
    }
    return { mimeType: img.inlineData.mimeType ?? "image/png", base64: img.inlineData.data, model };
  });
}
