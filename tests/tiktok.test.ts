import { describe, expect, it } from "vitest";
import { extractStartDate, heuristicParse } from "@/lib/ai/extract";
import { normalizeSocialUrl, tiktokLibraryUrl } from "@/lib/meta/parse";

describe("tiktok support", () => {
  it("parses TikTok 'First shown' dates", () => {
    expect(extractStartDate("First shown: 11/03/2026")).toBe("2026-11-03");
    expect(extractStartDate("First shown: 2026/11/03")).toBe("2026-11-03");
    expect(extractStartDate("First shown Nov 3, 2026")).toBe("2026-11-03");
    expect(extractStartDate("Started running on Nov 3, 2026")).toBe("2026-11-03");
  });
  it("heuristic split works with Ad ID and tags tiktok", () => {
    const raw = "Ad ID: 1801234567890123\nFirst shown: 11/03/2026\nTikTok\nعرض الشتاء خصم 20% على كل الوجبات\n\nAd ID: 1801234567890999\nFirst shown: 11/05/2026\nوجبة عائلية مع مشروبات";
    const r = heuristicParse(raw);
    expect(r).toHaveLength(2);
    expect(r[0].start_date).toBe("2026-11-03");
    expect(r[0].platforms).toContain("tiktok");
  });
  it("normalizes tiktok urls and builds library url", () => {
    expect(normalizeSocialUrl("www.tiktok.com/@brand", "tiktok")).toBe("https://tiktok.com/@brand".replace("tiktok.com", "www.tiktok.com"));
    expect(() => normalizeSocialUrl("https://instagram.com/x", "tiktok")).toThrow();
    expect(tiktokLibraryUrl("مطعم")).toContain("library.tiktok.com/ads");
  });
});

import { labeledDate } from "@/lib/ai/extract";
describe("labeledDate", () => {
  it("handles orders and day>12 disambiguation", () => {
    expect(labeledDate("Last shown: 12/04/2026", "(?:Last shown)")).toBe("2026-12-04");
    expect(labeledDate("Last shown: 25/04/2026", "(?:Last shown)")).toBe("2026-04-25");
    expect(labeledDate("Last shown: 3 Nov 2026", "(?:Last shown)")).toBe("2026-11-03");
    expect(labeledDate("nothing", "(?:Last shown)")).toBeNull();
  });
});
