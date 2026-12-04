/**
 * طبقة مزوّد الذكاء الاصطناعي (Anthropic أو OpenAI) عبر REST مباشرة.
 * تعيد JSON مُحلَّلاً. التحقق من البنية يتم في schemas.ts.
 */

export type AiProvider = "anthropic" | "openai";

export interface AiConfig {
  provider: AiProvider;
  apiKey: string;
  model?: string | null;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export const DEFAULT_MODELS: Record<AiProvider, string> = {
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
  if (status === 404) return new AiError(`النموذج غير موجود لدى ${provider}: ${msg}`, "model_not_found");
  return new AiError(`خطأ من ${provider}: ${msg}`, "provider_error");
}

export async function completeJson(
  cfg: AiConfig,
  system: string,
  user: string,
  maxTokens = 4096,
): Promise<{ data: unknown; model: string }> {
  if (!cfg.apiKey) throw new AiError("لم يُضبط مفتاح API لمزوّد الذكاء الاصطناعي", "missing_key");
  const f = cfg.fetchImpl ?? fetch;
  const model = cfg.model || DEFAULT_MODELS[cfg.provider];
  const timeout = cfg.timeoutMs ?? 120_000;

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
