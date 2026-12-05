import { describe, expect, it } from "vitest";
import { briefSchema, calendarResultSchema, copyPrompt, copyResultSchema, optionsSchema, videoResultSchema } from "@/lib/ai/studio";
import { geminiGenerateImage } from "@/lib/ai/provider";

const brief = briefSchema.parse({ business: "مطعم بيت الشاورما", product: "شاورما على الفحم" });
const opts = optionsSchema.parse({});

describe("studio", () => {
  it("brief defaults and options defaults", () => {
    expect(brief.dialect).toBe("عراقية");
    expect(opts.variants).toBe(4);
    expect(opts.duration).toBe(30);
    expect(() => optionsSchema.parse({ duration: 45 })).toThrow();
  });
  it("prompt forbids invented offers when none given", () => {
    const p = copyPrompt(brief, opts, null);
    expect(p.system).toContain("لا تخترع");
    expect(p.user).toContain("لا تخترع عرضاً");
  });
  it("schemas tolerate partial output and cap sizes", () => {
    const c = copyResultSchema.parse({ variants: Array.from({ length: 9 }, () => ({ headline: "x", primary_text: "y" })) });
    expect(c.variants).toHaveLength(6);
    expect(c.variants[0].hashtags).toEqual([]);
    const v = videoResultSchema.parse({ title: "t", scenes: [{ seconds: "0-3", visual: "v" }] });
    expect(v.scenes[0].voiceover).toBe("");
    const cal = calendarResultSchema.parse({ weeks: [{ week: "2", posts: [{ day: "السبت", idea: "i" }] }] });
    expect(cal.weeks[0].week).toBe(2);
  });
  it("image: free-tier quota maps to billing_required", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ error: { message: "Quota exceeded ... limit: 0, model: gemini-3.1-flash-image" } }), { status: 429 })) as typeof fetch;
    await expect(geminiGenerateImage({ apiKey: "k", prompt: "p", fetchImpl })).rejects.toMatchObject({ code: "billing_required" });
  });
  it("image: returns inline data", async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: "AAAA" } }] } }] }), { status: 200 })) as typeof fetch;
    const r = await geminiGenerateImage({ apiKey: "k", prompt: "p", fetchImpl });
    expect(r.base64).toBe("AAAA");
  });
});
