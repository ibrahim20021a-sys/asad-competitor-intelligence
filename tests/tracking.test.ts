import { describe, expect, it } from "vitest";
import { computeTracking, type TrackAd } from "@/lib/tracking";
import { analysisRequestSchema, clientInputSchema, competitorInputSchema } from "@/lib/validation";
import { ideasResultSchema } from "@/lib/ai/schemas";
import { ideasPrompt } from "@/lib/ai/prompts";

const NOW = new Date("2026-12-04T12:00:00Z");
const ad = (id: string, start: string | null, stop: string | null = null): TrackAd => ({
  id, start_date: start, stop_date: stop, is_active: !stop, body: "نص " + id, link_title: null,
});

describe("computeTracking", () => {
  const ads = [
    ad("a", "2026-11-01T00:00:00Z"),
    ad("b", "2026-12-01T00:00:00Z"),
    ad("c", "2026-10-15T00:00:00Z", "2026-12-02T00:00:00Z"),
    ad("d", null),
  ];
  const t = computeTracking(ads, { now: NOW, weeks: 12 });

  it("builds 12 consecutive weeks ending today", () => {
    expect(t.weeks).toHaveLength(12);
    expect(t.weeks[11].weekStart).toBe("2026-11-28");
  });
  it("counts active, started and stopped per week", () => {
    const last = t.weeks[11];
    expect(last.active).toBe(3); // a, b, c (c stopped inside this week)
    expect(last.started).toBe(1); // b
    expect(last.stopped).toBe(1); // c
    const total = t.weeks.reduce((s, w) => s + w.started, 0);
    expect(total).toBe(3);
  });
  it("lists events newest first and last-7-day counts", () => {
    expect(t.events[0]).toMatchObject({ type: "stopped", adId: "c" });
    expect(t.events.map((e) => e.adId)).toEqual(["c", "b", "a", "c"]);
    expect(t.last7).toEqual({ started: 1, stopped: 1 });
    expect(t.undatedAds).toBe(1);
  });
  it("ignores future stop dates as events", () => {
    const f = computeTracking([ad("x", "2026-11-20T00:00:00Z", "2027-01-01T00:00:00Z")], { now: NOW });
    expect(f.events.map((e) => e.type)).toEqual(["started"]);
  });
});

describe("clients & ideas validation", () => {
  const id1 = "11111111-1111-4111-8111-111111111111";
  const id2 = "22222222-2222-4222-8222-222222222222";
  it("ideas accepts 1..8 competitors with optional client/brief", () => {
    expect(analysisRequestSchema.safeParse({ kind: "ideas", competitorIds: [id1] }).success).toBe(true);
    expect(analysisRequestSchema.safeParse({ kind: "ideas", competitorIds: [id1, id2], clientId: id1, brief: "رمضان" }).success).toBe(true);
    expect(analysisRequestSchema.safeParse({ kind: "ideas", competitorIds: [id1], clientId: "bad" }).success).toBe(false);
  });
  it("client input and competitor client link", () => {
    expect(clientInputSchema.parse({ name: " مطعم " }).name).toBe("مطعم");
    expect(clientInputSchema.safeParse({ name: "" }).success).toBe(false);
    expect(competitorInputSchema.parse({ name: "x", client_id: "" }).client_id).toBeNull();
    expect(competitorInputSchema.parse({ name: "x", client_id: id1 }).client_id).toBe(id1);
    expect(competitorInputSchema.safeParse({ name: "x", client_id: "nope" }).success).toBe(false);
  });
  it("ideas schema defaults and prompt guards", () => {
    const r = ideasResultSchema.parse({ positioning: "p", ideas: [{ title: "t" }] });
    expect(r.ideas[0].primary_text).toBe("");
    expect(r.avoid).toEqual([]);
    const { system, user } = ideasPrompt({ name: "مطعم", industry: "مطاعم", brief: null }, [], []);
    expect(system).toContain("لا تخترع حقائق عن العميل");
    expect(system).toContain("لهجة عراقية");
    expect(user).toContain("مطعم");
  });
});

describe("ads saved as stopped without a stop date", () => {
  it("stop counting them active after they were saved", () => {
    const t = computeTracking(
      [{ id: "z", start_date: "2026-10-01T00:00:00Z", stop_date: null, is_active: false, body: "x", link_title: null, created_at: "2026-11-10T00:00:00Z" }],
      { now: NOW, weeks: 12 },
    );
    expect(t.weeks[11].active).toBe(0);
    expect(t.weeks.find((w) => w.weekStart === "2026-11-07")!.active).toBe(1);
    expect(t.events.map((e) => e.type)).toEqual(["started"]);
  });
});
