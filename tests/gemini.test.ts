import { describe, expect, it } from "vitest";
import { completeJson, resolveAiConfig } from "@/lib/ai/provider";

describe("Gemini provider", () => {
  it("calls generateContent with key header, JSON mode and default model", async () => {
    let url = "";
    let init: RequestInit | undefined;
    const fetchImpl = (async (u: string, i?: RequestInit) => {
      url = u;
      init = i;
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
    }) as unknown as typeof fetch;
    const r = await completeJson({ provider: "gemini", apiKey: "g-key", fetchImpl }, "sys", "usr");
    expect(r.data).toEqual({ ok: true });
    expect(r.model).toBe("gemini-3.5-flash-lite");
    expect(url).toContain("/models/gemini-3.5-flash-lite:generateContent");
    expect(url).not.toContain("g-key");
    expect((init!.headers as Record<string, string>)["x-goog-api-key"]).toBe("g-key");
    const body = JSON.parse(init!.body as string);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.systemInstruction.parts[0].text).toBe("sys");
  });

  it("maps invalid key and rate limit errors", async () => {
    const bad = (async () =>
      new Response(JSON.stringify({ error: { message: "API key not valid. Please pass a valid API key." } }), { status: 400 })) as unknown as typeof fetch;
    await expect(completeJson({ provider: "gemini", apiKey: "x", fetchImpl: bad }, "s", "u")).rejects.toMatchObject({ code: "auth" });
    const limited = (async () => new Response("{}", { status: 429 })) as unknown as typeof fetch;
    await expect(completeJson({ provider: "gemini", apiKey: "x", fetchImpl: limited }, "s", "u", 100, [1, 1])).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("reports empty / blocked responses clearly", async () => {
    const blocked = (async () => new Response(JSON.stringify({ promptFeedback: { blockReason: "SAFETY" } }))) as unknown as typeof fetch;
    await expect(completeJson({ provider: "gemini", apiKey: "x", fetchImpl: blocked }, "s", "u")).rejects.toMatchObject({ code: "empty" });
  });
});

describe("resolveAiConfig", () => {
  it("defaults to gemini and picks the matching key", () => {
    expect(resolveAiConfig({ gemini_api_key: "g" })).toEqual({ provider: "gemini", apiKey: "g", model: null });
    expect(resolveAiConfig({ ai_provider: "anthropic", anthropic_api_key: "a" }).apiKey).toBe("a");
    expect(resolveAiConfig({ ai_provider: "openai", openai_api_key: "o" }).provider).toBe("openai");
  });
  it("ignores a model name from another provider", () => {
    expect(resolveAiConfig({ ai_provider: "gemini", ai_model: "claude-sonnet-5-5" }).model).toBeNull();
    expect(resolveAiConfig({ ai_provider: "gemini", ai_model: "gemini-3.8-flash" }).model).toBe("gemini-3.8-flash");
  });
});

describe("retry on transient overload", () => {
  it("retries 503 then succeeds", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n++;
      if (n < 3) return new Response(JSON.stringify({ error: { message: "high demand" } }), { status: 503 });
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ok":1}' }] } }] }));
    }) as unknown as typeof fetch;
    const r = await completeJson({ provider: "gemini", apiKey: "k", fetchImpl }, "s", "u", 100, [1, 1]);
    expect(r.data).toEqual({ ok: 1 });
    expect(n).toBe(3);
  });
  it("does not retry auth errors and gives up after retries", async () => {
    let n = 0;
    const auth = (async () => { n++; return new Response("{}", { status: 401 }); }) as unknown as typeof fetch;
    await expect(completeJson({ provider: "openai", apiKey: "k", fetchImpl: auth }, "s", "u", 100, [1, 1])).rejects.toMatchObject({ code: "auth" });
    expect(n).toBe(1);
    const busy = (async () => new Response("{}", { status: 503 })) as unknown as typeof fetch;
    await expect(completeJson({ provider: "gemini", apiKey: "k", fetchImpl: busy }, "s", "u", 100, [1, 1])).rejects.toMatchObject({ code: "overloaded" });
  });
});

describe("retry on malformed JSON", () => {
  it("retries once when the model returns broken JSON", async () => {
    let n = 0;
    const fetchImpl = (async () => {
      n++;
      const text = n === 1 ? '{"ideas":[{"title":"مقطوع' : '{"ok":true}';
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }));
    }) as unknown as typeof fetch;
    const r = await completeJson({ provider: "gemini", apiKey: "k", fetchImpl }, "s", "u", 100, [1, 1]);
    expect(r.data).toEqual({ ok: true });
    expect(n).toBe(2);
  });
});
