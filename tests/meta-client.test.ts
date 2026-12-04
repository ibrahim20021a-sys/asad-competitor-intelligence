import { describe, expect, it, vi } from "vitest";
import { fetchAdsByPageIds, mapMetaError, MetaApiError, normalizeAd } from "@/lib/meta/client";

const NOW = new Date("2026-12-01T00:00:00Z");

function res(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("normalizeAd", () => {
  it("maps fields, strips token, computes activity", () => {
    const n = normalizeAd(
      {
        id: "999",
        page_id: "1",
        page_name: "P",
        ad_creative_bodies: ["عرض خاص", "عرض خاص", "توصيل مجاني"],
        ad_delivery_start_time: "2026-11-01",
        ad_snapshot_url: "https://www.facebook.com/ads/archive/render_ad/?id=999&access_token=TOKEN",
        publisher_platforms: ["facebook", "instagram"],
        spend: { lower_bound: "100", upper_bound: "199" },
      },
      NOW,
    );
    expect(n.body).toContain("عرض خاص");
    expect(n.body).toContain("توصيل مجاني");
    expect(n.body!.match(/عرض خاص/g)).toHaveLength(1);
    expect(n.is_active).toBe(true);
    expect(n.spend_lower).toBe(100);
    expect(n.spend_upper).toBe(199);
    expect(JSON.stringify(n.raw)).not.toContain("TOKEN");
    expect(n.library_url).toBe("https://www.facebook.com/ads/library/?id=999");
  });
  it("marks stopped ads inactive", () => {
    expect(normalizeAd({ id: "1", ad_delivery_stop_time: "2026-10-01" }, NOW).is_active).toBe(false);
  });
});

describe("fetchAdsByPageIds", () => {
  it("chunks page ids by 10, follows paging, dedupes", async () => {
    const calls: string[] = [];
    const fetchImpl = vi.fn(async (url: string) => {
      calls.push(url);
      const u = new URL(url);
      if (u.searchParams.get("after") === "p2") return res({ data: [{ id: "b" }, { id: "a" }] });
      return res({
        data: [{ id: "a" }],
        paging: calls.length === 1 ? { next: url + "&after=p2" } : undefined,
      });
    }) as unknown as typeof fetch;
    const ids = Array.from({ length: 12 }, (_, i) => String(100000 + i));
    const r = await fetchAdsByPageIds({
      accessToken: "t",
      apiVersion: "v26.0",
      pageIds: ids,
      countries: ["IQ"],
      fetchImpl,
      now: NOW,
    });
    expect(r.ads.map((a) => a.ad_archive_id).sort()).toEqual(["a", "b"]);
    expect(r.requests).toBe(3);
    const first = new URL(calls[0]);
    expect(JSON.parse(first.searchParams.get("search_page_ids")!)).toHaveLength(10);
    expect(first.searchParams.get("ad_reached_countries")).toBe('["IQ"]');
    expect(first.pathname).toBe("/v26.0/ads_archive");
  });

  it("stops at maxPages and flags truncation", async () => {
    const fetchImpl = (async (url: string) =>
      res({ data: [{ id: String(Math.random()) }], paging: { next: url } })) as unknown as typeof fetch;
    const r = await fetchAdsByPageIds({
      accessToken: "t", apiVersion: "v26.0", pageIds: ["123456"], countries: ["ALL"], fetchImpl, maxPages: 2,
    });
    expect(r.truncated).toBe(true);
    expect(r.requests).toBe(2);
  });

  it("maps Graph errors to Arabic MetaApiError", async () => {
    const fetchImpl = (async () => res({ error: { code: 190, message: "expired" } }, 400)) as unknown as typeof fetch;
    await expect(
      fetchAdsByPageIds({ accessToken: "t", apiVersion: "v26.0", pageIds: ["123456"], countries: ["ALL"], fetchImpl }),
    ).rejects.toMatchObject({ code: "invalid_token" });
  });

  it("validates inputs", async () => {
    await expect(
      fetchAdsByPageIds({ accessToken: "", apiVersion: "v26.0", pageIds: ["1"], countries: [] }),
    ).rejects.toBeInstanceOf(MetaApiError);
    await expect(
      fetchAdsByPageIds({ accessToken: "t", apiVersion: "26", pageIds: ["123456"], countries: [] }),
    ).rejects.toMatchObject({ code: "invalid_version" });
  });
});

describe("mapMetaError", () => {
  it("handles rate limits and permissions", () => {
    expect(mapMetaError(400, { error: { code: 613 } }).code).toBe("rate_limited");
    expect(mapMetaError(400, { error: { code: 10 } }).code).toBe("permission_denied");
    expect(mapMetaError(400, { error: { code: 100, message: "x" } }).code).toBe("invalid_parameter");
  });
});
