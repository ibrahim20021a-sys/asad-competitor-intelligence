import { describe, expect, it } from "vitest";
import {
  adLibraryAdUrl,
  adLibraryPageUrl,
  extractPageId,
  normalizeSocialUrl,
  parseCountries,
  parsePageIds,
  stripAccessToken,
} from "@/lib/meta/parse";

describe("extractPageId", () => {
  it("accepts raw numeric ids", () => expect(extractPageId("123456789012")).toBe("123456789012"));
  it("reads view_all_page_id from Ad Library URLs", () =>
    expect(
      extractPageId("https://www.facebook.com/ads/library/?active_status=all&view_all_page_id=987654321&country=IQ"),
    ).toBe("987654321"));
  it("reads profile.php ids", () =>
    expect(extractPageId("https://m.facebook.com/profile.php?id=100064123456789")).toBe("100064123456789"));
  it("rejects usernames (API needs numeric ids)", () => expect(extractPageId("facebook.com/nike")).toBeNull());
  it("rejects non-facebook hosts", () => expect(extractPageId("https://evil.com/?view_all_page_id=12345678")).toBeNull());
  it("rejects too-short numbers", () => expect(extractPageId("1234")).toBeNull());
});

describe("parsePageIds", () => {
  it("splits on commas, Arabic commas and whitespace, dedupes", () => {
    const r = parsePageIds("111111, 222222،111111\nhttps://facebook.com/ads/library/?view_all_page_id=333333 bad");
    expect(r.ids).toEqual(["111111", "222222", "333333"]);
    expect(r.invalid).toEqual(["bad"]);
  });
});

describe("normalizeSocialUrl", () => {
  it("normalizes instagram", () =>
    expect(normalizeSocialUrl("instagram.com/brand#x", "instagram")).toBe("https://instagram.com/brand"));
  it("rejects wrong platform", () => expect(() => normalizeSocialUrl("https://facebook.com/x", "instagram")).toThrow());
  it("accepts m.facebook.com", () =>
    expect(normalizeSocialUrl("http://m.facebook.com/page", "facebook")).toBe("https://m.facebook.com/page"));
});

describe("urls & tokens", () => {
  it("strips access tokens", () => {
    const out = stripAccessToken("https://www.facebook.com/ads/archive/render_ad/?id=1&access_token=SECRET");
    expect(out).not.toContain("SECRET");
    expect(out).toContain("id=1");
  });
  it("builds public library urls without tokens", () => {
    expect(adLibraryAdUrl("42")).toBe("https://www.facebook.com/ads/library/?id=42");
    expect(adLibraryPageUrl("55555", "IQ")).toContain("view_all_page_id=55555");
  });
  it("parses countries", () => {
    expect(parseCountries("iq, ae")).toEqual(["IQ", "AE"]);
    expect(parseCountries("IQ,ALL")).toEqual(["ALL"]);
    expect(parseCountries("")).toEqual(["ALL"]);
    expect(parseCountries("IQ, Iraq")).toEqual(["IQ"]);
  });
});
