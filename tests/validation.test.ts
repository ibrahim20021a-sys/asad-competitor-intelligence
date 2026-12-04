import { describe, expect, it } from "vitest";
import { analysisRequestSchema, competitorInputSchema, manualAdSchema } from "@/lib/validation";

describe("competitorInputSchema", () => {
  it("normalizes links and page ids", () => {
    const r = competitorInputSchema.parse({
      name: " متجر  ",
      instagram_url: "instagram.com/shop",
      facebook_url: "",
      meta_page_ids: "https://www.facebook.com/ads/library/?view_all_page_id=123456789, 987654321",
      tags: "ملابس، أطفال",
    });
    expect(r.name).toBe("متجر");
    expect(r.instagram_url).toBe("https://instagram.com/shop");
    expect(r.facebook_url).toBeNull();
    expect(r.meta_page_ids).toEqual(["123456789", "987654321"]);
    expect(r.tags).toEqual(["ملابس", "أطفال"]);
    expect(r.country).toBe("IQ");
  });
  it("rejects bad page ids and wrong platform links", () => {
    expect(competitorInputSchema.safeParse({ name: "a", meta_page_ids: "facebook.com/brand" }).success).toBe(false);
    expect(competitorInputSchema.safeParse({ name: "a", instagram_url: "https://tiktok.com/x" }).success).toBe(false);
    expect(competitorInputSchema.safeParse({ name: "" }).success).toBe(false);
  });
});

describe("manualAdSchema", () => {
  it("accepts a valid manual ad", () => {
    const r = manualAdSchema.parse({ body: "خصم 20%", platforms: ["instagram"], start_date: "2026-11-01" });
    expect(r.start_date).toBe("2026-11-01T00:00:00.000Z");
    expect(r.is_active).toBe(true);
  });
  it("rejects stop before start and non-numeric archive id", () => {
    expect(manualAdSchema.safeParse({ body: "abc", start_date: "2026-11-05", stop_date: "2026-11-01" }).success).toBe(false);
    expect(manualAdSchema.safeParse({ body: "abc", ad_archive_id: "abc" }).success).toBe(false);
  });
});

describe("analysisRequestSchema", () => {
  const id1 = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  it("enforces cardinality per kind", () => {
    expect(analysisRequestSchema.safeParse({ kind: "content", competitorIds: [id1] }).success).toBe(true);
    expect(analysisRequestSchema.safeParse({ kind: "content", competitorIds: [id1, id2] }).success).toBe(false);
    expect(analysisRequestSchema.safeParse({ kind: "comparison", competitorIds: [id1] }).success).toBe(false);
    expect(analysisRequestSchema.safeParse({ kind: "comparison", competitorIds: [id1, id2] }).success).toBe(true);
  });
});
