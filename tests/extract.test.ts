import { describe, expect, it } from "vitest";
import {
  extractStartDate,
  heuristicParse,
  normalizeForMatch,
  sniffImageType,
  sourceCoverage,
  splitByLibraryId,
  verifyAiPasted,
} from "@/lib/ai/extract";
import { geminiVisionJson } from "@/lib/ai/provider";

const EN = `Active
Library ID: 1234567890123
Started running on Nov 15, 2026
Platforms
See ad details
Al Nukhba Restaurant
Sponsored
وجبة عائلية لـ 4 أشخاص بـ 25 ألف دينار 🍗 التوصيل مجاني داخل بغداد
Send message
Inactive
Library ID: 9876543210987
Started running on Oct 2, 2026
Platforms
See ad details
Al Nukhba Restaurant
Sponsored
افتتاح فرع المنصور! خصم 25% لمدة أسبوع
Learn more`;

const AR = `نشط
معرّف المكتبة: 5550001112223
بدأ عرضه في ٢٠ تشرين الثاني ٢٠٢٦
المنصات
ممول
غداء الموظفين: وجبة + مشروب بسعر واحد`;

describe("normalize & coverage", () => {
  it("normalizes Arabic variants and digits", () => {
    expect(normalizeForMatch("إستمارة ٢٥")).toBe("استماره 25");
  });
  it("coverage is high for copied text and low for invented text", () => {
    expect(sourceCoverage("وجبة عائلية لـ 4 أشخاص", EN)).toBe(1);
    expect(sourceCoverage("خصم 50% على البيتزا الإيطالية الفاخرة", EN)).toBeLessThan(0.5);
  });
});

describe("dates", () => {
  it("parses English and Arabic (Levantine & Egyptian month names)", () => {
    expect(extractStartDate("Started running on Nov 15, 2026")).toBe("2026-11-15");
    expect(extractStartDate("Started running on 3 December 2026")).toBe("2026-12-03");
    expect(extractStartDate("بدأ عرضه في ٢٠ تشرين الثاني ٢٠٢٦")).toBe("2026-11-20");
    expect(extractStartDate("بدأ العرض في 5 نوفمبر 2026")).toBe("2026-11-05");
    expect(extractStartDate("no date here")).toBeNull();
  });
});

describe("heuristic parse", () => {
  it("splits by library id and extracts body, date, status", () => {
    const ads = heuristicParse(EN);
    expect(ads.map((a) => a.ad_archive_id)).toEqual(["1234567890123", "9876543210987"]);
    expect(ads[0].body).toContain("وجبة عائلية");
    expect(ads[0].body).not.toContain("Send message");
    expect(ads[0].start_date).toBe("2026-11-15");
    expect(ads[1].is_active).toBe(false);
    expect(ads[1].body).toContain("افتتاح فرع المنصور");
  });
  it("handles Arabic UI labels", () => {
    const ads = heuristicParse(AR);
    expect(ads).toHaveLength(1);
    expect(ads[0].ad_archive_id).toBe("5550001112223");
    expect(ads[0].start_date).toBe("2026-11-20");
    expect(ads[0].body).toContain("غداء الموظفين");
  });
  it("finds ids", () => expect(splitByLibraryId(EN + AR)).toHaveLength(3));
});

describe("verifyAiPasted — anti-fabrication", () => {
  it("keeps faithful ads and drops invented text / ids / future dates", () => {
    const out = verifyAiPasted(
      EN,
      {
        ads: [
          { library_id: "1234567890123", body: "وجبة عائلية لـ 4 أشخاص بـ 25 ألف دينار 🍗 التوصيل مجاني داخل بغداد", start_date: "2026-11-15", is_active: true, platforms: ["Instagram", "myspace"] },
          { library_id: "1111111111111", body: "افتتاح فرع المنصور", start_date: null, is_active: true, platforms: [] },
          { library_id: null, body: "عرض حصري على البيتزا الإيطالية مع مشروب غازي مجاني للطلاب", start_date: null, is_active: true, platforms: [] },
          { library_id: "9876543210987", body: "افتتاح فرع المنصور! خصم 25% لمدة أسبوع", start_date: "2099-01-01", is_active: false, platforms: [] },
          { library_id: "1234567890123", body: "وجبة عائلية لـ 4 أشخاص", start_date: null, is_active: true, platforms: [] },
        ],
      },
      new Date("2026-12-04T00:00:00Z"),
    );
    expect(out.candidates.map((c) => c.ad_archive_id)).toEqual(["1234567890123", "9876543210987"]);
    expect(out.candidates[0].platforms).toEqual(["instagram"]);
    expect(out.candidates[1].start_date).toBeNull();
    expect(out.dropped).toHaveLength(2);
    expect(out.dropped.map((d) => d.reason).join(" ")).toMatch(/معرّف غير موجود/);
    expect(out.dropped.map((d) => d.reason).join(" ")).toMatch(/لا يطابق المصدر/);
  });
  it("survives malformed AI output", () => {
    expect(verifyAiPasted(EN, { nope: 1 }).candidates).toEqual([]);
    expect(verifyAiPasted(EN, { ads: [{ body: 5 }] }).candidates).toEqual([]);
  });
});

describe("images", () => {
  it("sniffs real image types by magic bytes", () => {
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffImageType(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe("image/webp");
    expect(sniffImageType(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });
  it("sends inline image to Gemini and parses JSON", async () => {
    let body: { contents: { parts: { inline_data?: { mime_type: string } }[] }[] } | null = null;
    const fetchImpl = (async (_u: string, i?: RequestInit) => {
      body = JSON.parse(i!.body as string);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"ad_text":"خصم"}' }] } }] }));
    }) as unknown as typeof fetch;
    const r = await geminiVisionJson({ apiKey: "k", system: "s", prompt: "p", image: { mimeType: "image/png", base64: "AAA" }, fetchImpl });
    expect(r.data).toEqual({ ad_text: "خصم" });
    expect(body!.contents[0].parts[0].inline_data!.mime_type).toBe("image/png");
  });
});

describe("heuristic boundaries", () => {
  it("does not leak previous ad text or the page name into the body", () => {
    const ads = heuristicParse(EN);
    expect(ads[0].body).toBe("وجبة عائلية لـ 4 أشخاص بـ 25 ألف دينار 🍗 التوصيل مجاني داخل بغداد");
    expect(ads[1].body).toBe("افتتاح فرع المنصور! خصم 25% لمدة أسبوع");
    expect(ads[1].body).not.toContain("بغداد");
    expect(ads.every((a) => !a.body.includes("Al Nukhba"))).toBe(true);
  });
  it("keeps multi-line bodies and works without a status line", () => {
    const raw = "Library ID: 111111111\nSponsored\nسطر أول من الإعلان\nسطر ثانٍ من الإعلان\nLibrary ID: 222222222\nنص الإعلان الثاني";
    const ads = heuristicParse(raw);
    expect(ads[0].body).toBe("سطر أول من الإعلان\nسطر ثانٍ من الإعلان");
    expect(ads[1].body).toBe("نص الإعلان الثاني");
  });
});
