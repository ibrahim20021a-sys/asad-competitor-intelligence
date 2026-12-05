import { describe, expect, it } from "vitest";
import { baghdadDay, reminderFor, reminderText } from "@/lib/notify-rules";
import { hasFeature, minPlanFor } from "@/lib/plans";

const now = new Date("2026-12-05T04:00:00Z");
const day = 86_400_000;
const iso = (d: number) => new Date(now.getTime() + d * day).toISOString();
const base = { id: "o1", name: "شركة", status: "active", trial_ends_at: null as string | null, paid_until: null as string | null };

describe("reminders", () => {
  it("trial: 3-day and 1-day reminders, nothing earlier", () => {
    expect(reminderFor({ ...base, plan: "trial", trial_ends_at: iso(10) }, now)).toBeNull();
    expect(reminderFor({ ...base, plan: "trial", trial_ends_at: iso(2.5) }, now)?.kind).toBe("trial_3d");
    expect(reminderFor({ ...base, plan: "trial", trial_ends_at: iso(0.5) }, now)?.kind).toBe("trial_1d");
  });
  it("trial ended recently, but not long ago", () => {
    expect(reminderFor({ ...base, plan: "trial", trial_ends_at: iso(-1) }, now)?.kind).toBe("trial_ended");
    expect(reminderFor({ ...base, plan: "trial", trial_ends_at: iso(-5) }, now)).toBeNull();
  });
  it("paid: 5-day, 1-day and ended", () => {
    expect(reminderFor({ ...base, plan: "pro", paid_until: iso(4) }, now)?.kind).toBe("paid_5d");
    expect(reminderFor({ ...base, plan: "pro", paid_until: iso(1) }, now)?.kind).toBe("paid_1d");
    expect(reminderFor({ ...base, plan: "pro", paid_until: iso(-1) }, now)?.kind).toBe("paid_ended");
    expect(reminderFor({ ...base, plan: "pro", paid_until: iso(20) }, now)).toBeNull();
  });
  it("suspended gets nothing; key is stable per period", () => {
    expect(reminderFor({ ...base, plan: "pro", status: "suspended", paid_until: iso(1) }, now)).toBeNull();
    const a = reminderFor({ ...base, plan: "trial", trial_ends_at: iso(2.5) }, now)!;
    const b = reminderFor({ ...base, plan: "trial", trial_ends_at: iso(2.5) }, new Date(now.getTime() + 3600_000))!;
    expect(a.key).toBe(b.key);
  });
  it("texts exist for every kind", () => {
    for (const k of ["trial_3d", "trial_1d", "trial_ended", "paid_5d", "paid_1d", "paid_ended"] as const) {
      expect(reminderText(k, { ...base, plan: "pro" }).subject.length).toBeGreaterThan(5);
    }
  });
  it("baghdad day", () => {
    expect(baghdadDay(new Date("2026-12-05T22:00:00Z"))).toEqual({ isSunday: true, date: "2026-12-06" });
    expect(baghdadDay(new Date("2026-12-05T12:00:00Z")).isSunday).toBe(false);
  });
});

describe("features by plan", () => {
  const o = (plan: string) => ({ plan, status: "active", trial_ends_at: null, paid_until: null });
  it("starter is basic, pro adds ideas/tracking/clients, agency has client reports", () => {
    expect(hasFeature(o("starter"), "ideas")).toBe(false);
    expect(hasFeature(o("pro"), "ideas")).toBe(true);
    expect(hasFeature(o("pro"), "client_reports")).toBe(false);
    expect(hasFeature(o("agency"), "client_reports")).toBe(true);
    expect(hasFeature(o("trial"), "client_reports")).toBe(true);
    expect(minPlanFor("ideas").id).toBe("pro");
    expect(minPlanFor("client_reports").id).toBe("agency");
  });
});

import { freeResultSchema } from "@/lib/ai/free-tool";
describe("free tool schema", () => {
  it("trims lists and tolerates missing fields", () => {
    const r = freeResultSchema.parse({ summary: "x", offers: ["a", "", "b", "c", "d", "e"], sample_idea: null });
    expect(r.offers).toEqual(["a", "b", "c", "d"]);
    expect(r.is_ads).toBe(true);
    expect(r.angles).toEqual([]);
  });
});
