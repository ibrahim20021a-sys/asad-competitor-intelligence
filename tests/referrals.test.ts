import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { normalizeCode, FRIEND_BONUS_DAYS, REFERRER_REWARD_DAYS } from "@/lib/referrals";

describe("referrals", () => {
  it("normalizes and validates codes", () => {
    expect(normalizeCode(" ab3k9z ")).toBe("AB3K9Z");
    expect(normalizeCode("x")).toBeNull();
    expect(normalizeCode("bad code!")).toBeNull();
    expect(normalizeCode(null)).toBeNull();
  });
  it("reward constants", () => {
    expect(FRIEND_BONUS_DAYS).toBe(7);
    expect(REFERRER_REWARD_DAYS).toBe(30);
  });
});
