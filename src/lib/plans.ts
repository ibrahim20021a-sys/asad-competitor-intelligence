/**
 * الباقات وحدودها. الأسعار بالدولار شهرياً (تُدفع بالدينار بسعر اليوم).
 * تُعدَّل هنا فقط — الواجهة والحدود تقرأ من هذا الملف.
 */

export type PlanId = "trial" | "starter" | "pro" | "agency";

/** خدمات تُفتح حسب الباقة (التحليل والمقارنة والتقارير الأساسية متاحة للجميع). */
export type Feature = "ideas" | "tracking" | "clients" | "client_reports" | "weekly_report" | "images";

export const FEATURE_LABELS: Record<Feature, string> = {
  ideas: "الأفكار الإعلانية",
  tracking: "تتبّع التغيّرات",
  clients: "مساحات العملاء",
  client_reports: "تقارير العملاء بهويتك",
  weekly_report: "التقرير الأسبوعي بالإيميل",
  images: "تصميم الصور بالذكاء الاصطناعي",
};

export interface Plan {
  id: PlanId;
  name: string;
  priceUsd: number;
  competitors: number;
  aiAnalysesPerMonth: number;
  members: number;
  tagline: string;
  features: string[];
  unlocks: Feature[];
}

export const TRIAL_DAYS = 14;

export const PLANS: Record<PlanId, Plan> = {
  trial: {
    id: "trial",
    name: "تجربة مجانية",
    priceUsd: 0,
    competitors: 3,
    aiAnalysesPerMonth: 15,
    members: 1,
    tagline: `${TRIAL_DAYS} يوماً بكل الميزات`,
    features: ["3 منافسين", "15 تحليلاً بالذكاء الاصطناعي", "كل الخدمات للتجربة", "مستخدم واحد"],
    unlocks: ["ideas", "tracking", "clients", "client_reports", "weekly_report", "images"],
  },
  starter: {
    id: "starter",
    name: "الأساسية",
    priceUsd: 29,
    competitors: 10,
    aiAnalysesPerMonth: 100,
    members: 2,
    tagline: "لأصحاب المشاريع",
    features: ["10 منافسين", "100 تحليل شهرياً", "تحليل المحتوى والعروض والجمهور", "تقدير الميزانية والمقارنة", "ستوديو: كاتب إعلانات وسيناريوهات وتقويم محتوى", "تقارير PDF", "مستخدمان"],
    unlocks: [],
  },
  pro: {
    id: "pro",
    name: "المحترفة",
    priceUsd: 79,
    competitors: 30,
    aiAnalysesPerMonth: 400,
    members: 5,
    tagline: "للمسوّقين والفرق",
    features: ["30 منافساً", "400 تحليل شهرياً", "كل ميزات الأساسية", "أفكار إعلانية بلهجة عراقية", "تتبّع التغيّرات", "مساحات للعملاء", "تقرير أسبوعي بالإيميل", "تصميم صور الإعلانات بالذكاء الاصطناعي", "5 مستخدمين"],
    unlocks: ["ideas", "tracking", "clients", "weekly_report", "images"],
  },
  agency: {
    id: "agency",
    name: "الوكالات",
    priceUsd: 149,
    competitors: 100,
    aiAnalysesPerMonth: 1500,
    members: 15,
    tagline: "للوكالات الإعلانية",
    features: ["100 منافس", "1500 تحليل شهرياً", "كل ميزات المحترفة", "تقارير العملاء بهويتك", "15 مستخدماً"],
    unlocks: ["ideas", "tracking", "clients", "client_reports", "weekly_report", "images"],
  },
};

export const PAID_PLANS: PlanId[] = ["starter", "pro", "agency"];

export interface OrgLike {
  plan: string;
  status: string;
  trial_ends_at: string | null;
  paid_until: string | null;
}

export type OrgState = "active_paid" | "trialing" | "expired" | "suspended";

export function planOf(org: OrgLike): Plan {
  return PLANS[(org.plan as PlanId) in PLANS ? (org.plan as PlanId) : "trial"];
}

export function orgState(org: OrgLike, now = new Date()): OrgState {
  if (org.status === "suspended") return "suspended";
  if (org.paid_until && new Date(org.paid_until).getTime() > now.getTime()) return "active_paid";
  if (org.plan === "trial" && org.trial_ends_at && new Date(org.trial_ends_at).getTime() > now.getTime()) return "trialing";
  return "expired";
}

export function canWrite(org: OrgLike, now = new Date()): boolean {
  const s = orgState(org, now);
  return s === "active_paid" || s === "trialing";
}

/** الأيام المتبقية في التجربة أو الاشتراك (null إن لم ينطبق). */
export function daysLeft(org: OrgLike, now = new Date()): number | null {
  const s = orgState(org, now);
  const end = s === "active_paid" ? org.paid_until : s === "trialing" ? org.trial_ends_at : null;
  if (!end) return null;
  return Math.max(0, Math.ceil((new Date(end).getTime() - now.getTime()) / 86_400_000));
}

export function startOfMonthIso(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export const STATE_LABELS: Record<OrgState, string> = {
  active_paid: "مشترك",
  trialing: "تجربة مجانية",
  expired: "منتهي",
  suspended: "موقوف",
};

export function hasFeature(org: OrgLike, feature: Feature): boolean {
  return planOf(org).unlocks.includes(feature);
}

/** أرخص باقة مدفوعة تفتح الخدمة. */
export function minPlanFor(feature: Feature): Plan {
  return PLANS[PAID_PLANS.find((id) => PLANS[id].unlocks.includes(feature)) ?? "agency"];
}
