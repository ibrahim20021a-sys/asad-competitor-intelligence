/** قواعد التذكير (دوال صافية قابلة للاختبار — بلا قاعدة بيانات). */
import { daysLeft, orgState, planOf, PLANS, type OrgLike } from "@/lib/plans";

export type ReminderKind = "trial_3d" | "trial_1d" | "trial_ended" | "paid_5d" | "paid_1d" | "paid_ended";

const DAY = 86_400_000;

export function reminderFor(
  org: OrgLike & { id: string },
  now = new Date(),
): { kind: ReminderKind; key: string } | null {
  const state = orgState(org, now);
  const left = daysLeft(org, now);
  const d = (iso: string | null) => (iso ? iso.slice(0, 10) : "na");
  const recent = (iso: string | null) => !!iso && now.getTime() - new Date(iso).getTime() <= 2 * DAY && new Date(iso) <= now;

  let kind: ReminderKind | null = null;
  let anchor: string | null = null;
  if (state === "trialing" && left !== null) {
    anchor = org.trial_ends_at;
    kind = left <= 1 ? "trial_1d" : left <= 3 ? "trial_3d" : null;
  } else if (state === "active_paid" && left !== null) {
    anchor = org.paid_until;
    kind = left <= 1 ? "paid_1d" : left <= 5 ? "paid_5d" : null;
  } else if (state === "expired") {
    if (org.plan !== "trial" && recent(org.paid_until)) {
      kind = "paid_ended";
      anchor = org.paid_until;
    } else if (org.plan === "trial" && recent(org.trial_ends_at)) {
      kind = "trial_ended";
      anchor = org.trial_ends_at;
    }
  }
  return kind ? { kind, key: `${kind}:${org.id}:${d(anchor)}` } : null;
}

export function reminderText(kind: ReminderKind, org: OrgLike & { name: string }): { subject: string; lines: string[]; cta: string } {
  const plan = planOf(org).name;
  const cheapest = `${PLANS.starter.priceUsd}$`;
  switch (kind) {
    case "trial_3d":
      return {
        subject: "باقي 3 أيام على تجربتك المجانية في اصعد CI",
        lines: [`تجربة «${org.name}» المجانية تنتهي خلال 3 أيام.`, `حتى ما يتوقف التحليل وإضافة المنافسين، اختر باقتك — تبدأ من ${cheapest} شهرياً.`, "بياناتك تبقى محفوظة بكل الأحوال."],
        cta: "اختر باقتك",
      };
    case "trial_1d":
      return {
        subject: "تجربتك المجانية تنتهي غداً",
        lines: [`تجربة «${org.name}» تنتهي خلال يوم واحد.`, "اشترك اليوم حتى تكمل بدون انقطاع."],
        cta: "اشترك الآن",
      };
    case "trial_ended":
      return {
        subject: "انتهت تجربتك المجانية — بياناتك محفوظة",
        lines: [`انتهت تجربة «${org.name}» المجانية. تقدر تتصفح بياناتك، لكن الإضافة والتحليل متوقفة.`, `فعّل باقة تبدأ من ${cheapest} شهرياً وكمّل من حيث وقفت.`],
        cta: "فعّل اشتراكك",
      };
    case "paid_5d":
      return {
        subject: "اشتراكك في اصعد CI ينتهي خلال 5 أيام",
        lines: [`اشتراك «${org.name}» بباقة «${plan}» ينتهي خلال 5 أيام.`, "جدّد مبكراً حتى ما ينقطع التحليل والتقرير الأسبوعي."],
        cta: "جدّد اشتراكك",
      };
    case "paid_1d":
      return {
        subject: "اشتراكك ينتهي غداً",
        lines: [`اشتراك «${org.name}» بباقة «${plan}» ينتهي خلال يوم واحد.`],
        cta: "جدّد الآن",
      };
    case "paid_ended":
      return {
        subject: "انتهى اشتراكك في اصعد CI",
        lines: [`انتهى اشتراك «${org.name}». بياناتك محفوظة، والإضافة والتحليل متوقفة لحين التجديد.`],
        cta: "جدّد اشتراكك",
      };
  }
}

/** هل اليوم أحد بتوقيت بغداد؟ ويرجع تاريخ اليوم بتوقيت بغداد. */
export function baghdadDay(now = new Date()): { isSunday: boolean; date: string } {
  const b = new Date(now.getTime() + 3 * 3_600_000); // بغداد UTC+3 بلا توقيت صيفي
  return { isSunday: b.getUTCDay() === 0, date: b.toISOString().slice(0, 10) };
}
