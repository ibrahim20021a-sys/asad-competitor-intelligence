import { describe, expect, it } from "vitest";
import { assistantReplySchema, assistantRequestSchema, buildContext } from "@/lib/ai/assistant";

describe("assistant", () => {
  const comps = [
    { id: "a", name: "مطعم أ", industry: null, ads: [{ start_date: new Date().toISOString(), stop_date: null, is_active: true, body: "خصم 20%", link_title: null }] },
    { id: "b", name: "مطعم ب", industry: "مطاعم", ads: [] },
  ];
  it("puts focused competitor first and caps size", () => {
    const t = buildContext(comps, [], "b");
    expect(t.indexOf("مطعم ب")).toBeLessThan(t.indexOf("مطعم أ"));
    expect(buildContext(comps, [{ kind: "content", title: "x", created_at: "2026-12-01T00:00:00Z", result: { s: "y".repeat(5000) } }], null, 500).length).toBeLessThan(560);
  });
  it("counts recent ads", () => {
    expect(buildContext(comps, [], null)).toContain("بدأت آخر 7 أيام: 1");
  });
  it("validates requests and replies", () => {
    expect(() => assistantRequestSchema.parse({ messages: [] })).toThrow();
    expect(assistantReplySchema.parse({ answer: "x", followups: ["a", "", "b", "c", "d"] }).followups).toEqual(["a", "b", "c"]);
  });
});
