import { describe, expect, it } from "vitest";
import { canWrite, daysLeft, orgState, planOf, PLANS, startOfMonthIso } from "@/lib/plans";

const now = new Date("2026-12-05T12:00:00Z");
const day = 86_400_000;
const iso = (offsetDays: number) => new Date(now.getTime() + offsetDays * day).toISOString();

describe("plans", () => {
  it("trial within period is trialing and writable", () => {
    const org = { plan: "trial", status: "active", trial_ends_at: iso(3.5), paid_until: null };
    expect(orgState(org, now)).toBe("trialing");
    expect(canWrite(org, now)).toBe(true);
    expect(daysLeft(org, now)).toBe(4);
  });

  it("trial past end is expired and read-only", () => {
    const org = { plan: "trial", status: "active", trial_ends_at: iso(-1), paid_until: null };
    expect(orgState(org, now)).toBe("expired");
    expect(canWrite(org, now)).toBe(false);
    expect(daysLeft(org, now)).toBeNull();
  });

  it("paid plan active until paid_until, then expired", () => {
    expect(orgState({ plan: "pro", status: "active", trial_ends_at: null, paid_until: iso(10) }, now)).toBe("active_paid");
    expect(orgState({ plan: "pro", status: "active", trial_ends_at: iso(5), paid_until: iso(-1) }, now)).toBe("expired");
  });

  it("suspended overrides everything", () => {
    const org = { plan: "agency", status: "suspended", trial_ends_at: null, paid_until: iso(100) };
    expect(orgState(org, now)).toBe("suspended");
    expect(canWrite(org, now)).toBe(false);
  });

  it("unknown plan falls back to trial limits", () => {
    expect(planOf({ plan: "weird", status: "active", trial_ends_at: null, paid_until: null })).toBe(PLANS.trial);
    expect(PLANS.starter.competitors).toBeLessThan(PLANS.pro.competitors);
    expect(PLANS.pro.competitors).toBeLessThan(PLANS.agency.competitors);
  });

  it("start of month is UTC first day", () => {
    expect(startOfMonthIso(now)).toBe("2026-12-01T00:00:00.000Z");
  });
});
