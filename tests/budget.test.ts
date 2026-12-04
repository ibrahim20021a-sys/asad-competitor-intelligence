import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASSUMPTIONS,
  estimateBudget,
  parseAssumptions,
  type BudgetAdInput,
} from "@/lib/budget/estimate";

const NOW = new Date("2026-12-01T00:00:00Z");
const ad = (o: Partial<BudgetAdInput> = {}): BudgetAdInput => ({
  start_date: "2026-11-01T00:00:00Z",
  stop_date: null,
  is_active: true,
  spend_lower: null,
  spend_upper: null,
  currency: null,
  platforms: ["facebook", "instagram"],
  source: "meta_ad_library",
  ...o,
});

describe("estimateBudget", () => {
  it("returns insufficient with zeros when no active ads", () => {
    const r = estimateBudget([ad({ is_active: false })], DEFAULT_ASSUMPTIONS, { now: NOW });
    expect(r.method).toBe("insufficient");
    expect(r.monthly).toEqual({ low: 0, mid: 0, high: 0 });
    expect(r.confidence.level).toBe("منخفضة");
  });

  it("heuristic: computes ad sets × daily per ad set and caps confidence", () => {
    const ads = Array.from({ length: 6 }, () => ad());
    const r = estimateBudget(ads, DEFAULT_ASSUMPTIONS, { now: NOW, dataAsOf: NOW });
    // low: ceil(6/5)=2 ×5 =10 ; mid: ceil(6/3)=2 ×15=30 ; high: ceil(6/2)=3 ×40=120
    expect(r.daily).toEqual({ low: 10, mid: 30, high: 120 });
    expect(r.monthly).toEqual({ low: 300, mid: 900, high: 3600 });
    expect(r.method).toBe("heuristic");
    expect(r.confidence.score).toBeLessThanOrEqual(40);
    expect(r.daily.low).toBeLessThanOrEqual(r.daily.mid);
    expect(r.daily.mid).toBeLessThanOrEqual(r.daily.high);
    expect(r.methodology.length).toBeGreaterThan(1);
    expect(r.disclaimers.length).toBeGreaterThan(0);
  });

  it("reported: uses Meta spend ranges divided by running days", () => {
    // 30 days running, spend 300–600 => 10–20 per day
    const r = estimateBudget(
      [ad({ spend_lower: 300, spend_upper: 600, currency: "USD" })],
      DEFAULT_ASSUMPTIONS,
      { now: NOW, dataAsOf: NOW },
    );
    expect(r.method).toBe("reported");
    expect(r.daily).toEqual({ low: 10, mid: 15, high: 20 });
    expect(r.confidence.score).toBeGreaterThan(40);
  });

  it("mixed sources add up", () => {
    const r = estimateBudget(
      [ad({ spend_lower: 300, spend_upper: 600, currency: "USD" }), ad()],
      DEFAULT_ASSUMPTIONS,
      { now: NOW },
    );
    expect(r.method).toBe("mixed");
    expect(r.daily.low).toBe(10 + 5);
    expect(r.daily.high).toBe(20 + 40);
  });

  it("ignores future-scheduled ads and counts signals", () => {
    const r = estimateBudget(
      [ad({ start_date: "2027-01-01T00:00:00Z" }), ad({ start_date: "2026-10-01T00:00:00Z" })],
      DEFAULT_ASSUMPTIONS,
      { now: NOW },
    );
    expect(r.signals.activeAds).toBe(1);
    expect(r.signals.sustainedAds).toBe(1);
    expect(r.signals.platforms).toEqual({ facebook: 1, instagram: 1 });
  });
});

describe("parseAssumptions", () => {
  it("defaults on empty", () => expect(parseAssumptions(null)).toEqual(DEFAULT_ASSUMPTIONS));
  it("merges partial JSON", () =>
    expect(parseAssumptions('{"dailyPerAdSet":{"low":2,"mid":15,"high":40}}').dailyPerAdSet.low).toBe(2));
  it("rejects inconsistent ordering", () =>
    expect(() => parseAssumptions({ dailyPerAdSet: { low: 50, mid: 10, high: 5 } })).toThrow());
  it("rejects negatives and bad currency", () => {
    expect(() => parseAssumptions({ sustainedDays: -1 })).toThrow();
    expect(() => parseAssumptions({ currency: "dollar" })).toThrow();
  });
});
