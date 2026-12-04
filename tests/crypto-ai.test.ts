import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { completeJson, extractJson } from "@/lib/ai/provider";
import { audienceResultSchema, contentResultSchema } from "@/lib/ai/schemas";
import { compactCompetitor, audiencePrompt } from "@/lib/ai/prompts";

const KEY = randomBytes(32).toString("base64");

describe("crypto", () => {
  it("round-trips and uses random IVs", () => {
    const a = encryptSecret("sk-secret", KEY);
    const b = encryptSecret("sk-secret", KEY);
    expect(a).not.toBe(b);
    expect(decryptSecret(a, KEY)).toBe("sk-secret");
  });
  it("fails with wrong key or tampering", () => {
    const a = encryptSecret("x", KEY);
    expect(() => decryptSecret(a, randomBytes(32).toString("base64"))).toThrow();
    expect(() => decryptSecret(a.slice(0, -3) + "AAA", KEY)).toThrow();
  });
  it("rejects bad key length", () => expect(() => encryptSecret("x", "short")).toThrow());
  it("masks", () => {
    expect(maskSecret("sk-ant-1234567890abcd")).toBe("••••••••abcd");
    expect(maskSecret(null)).toBeNull();
  });
});

describe("AI helpers", () => {
  it("extracts JSON from fenced or chatty output", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(extractJson('Here:\n{"a":{"b":2}} thanks')).toEqual({ a: { b: 2 } });
    expect(() => extractJson("no json")).toThrow();
  });

  it("calls Anthropic with correct headers and parses", async () => {
    let captured: RequestInit | undefined;
    const fetchImpl = (async (_url: string, init?: RequestInit) => {
      captured = init;
      return new Response(JSON.stringify({ content: [{ type: "text", text: '{"ok":true}' }] }));
    }) as unknown as typeof fetch;
    const r = await completeJson({ provider: "anthropic", apiKey: "k", fetchImpl }, "s", "u");
    expect(r.data).toEqual({ ok: true });
    expect((captured!.headers as Record<string, string>)["x-api-key"]).toBe("k");
  });

  it("maps 401 to Arabic auth error", async () => {
    const fetchImpl = (async () => new Response("{}", { status: 401 })) as unknown as typeof fetch;
    await expect(completeJson({ provider: "openai", apiKey: "k", fetchImpl }, "s", "u")).rejects.toMatchObject({
      code: "auth",
    });
  });

  it("requires a key", async () => {
    await expect(completeJson({ provider: "openai", apiKey: "" }, "s", "u")).rejects.toMatchObject({
      code: "missing_key",
    });
  });

  it("schemas apply defaults and coerce bad confidence", () => {
    const c = contentResultSchema.parse({ summary: "x" });
    expect(c.offers).toEqual([]);
    const a = audienceResultSchema.parse({
      disclaimer: "d",
      segments: [{ name: "n", description: "d", confidence: "very" }],
    });
    expect(a.segments[0].confidence).toBe("low");
  });

  it("compacts large competitor payloads and keeps inference disclaimer rule", () => {
    const ads = Array.from({ length: 120 }, (_, i) => ({
      id: String(i), source: "manual", page: null, text: "x".repeat(2000), title: null, caption: null,
      description: null, platforms: [], languages: [], start: null, active: i % 2 === 0,
    }));
    const c = compactCompetitor({ name: "A", industry: null, country: "IQ", ads });
    expect(c.ads).toHaveLength(80);
    expect(c.ads[0].active).toBe(true);
    expect(c.ads[0].text!.length).toBeLessThanOrEqual(701);
    expect(audiencePrompt(c).system).toContain("ليس بيانات استهداف فعلية");
  });
});
