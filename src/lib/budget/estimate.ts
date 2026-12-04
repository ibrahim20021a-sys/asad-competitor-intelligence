/**
 * مقدّر الميزانية — حتمي وشفاف (لا يستخدم الذكاء الاصطناعي في الأرقام).
 *
 * المبدأ: لا نعرف ميزانيات المنافسين الحقيقية. ننتج نطاقات وسيناريوهات مبنية على:
 *  1) نطاقات الصرف التي تنشرها Meta رسمياً (إن وُجدت — للإعلانات السياسية/القضايا فقط غالباً).
 *  2) افتراضات صريحة قابلة للتعديل لعدد الإعلانات في المجموعة الإعلانية والصرف اليومي للمجموعة.
 * كل رقم مرفق بالمنهجية والافتراضات ودرجة ثقة.
 */

export interface BudgetAdInput {
  start_date: string | null;
  stop_date: string | null;
  is_active: boolean;
  spend_lower: number | null;
  spend_upper: number | null;
  currency: string | null;
  platforms: string[];
  source: "meta_ad_library" | "manual";
}

export interface Scenario {
  low: number;
  mid: number;
  high: number;
}

export interface BudgetAssumptions {
  currency: string;
  /** كم إعلاناً يُفترض أنه يتشارك المجموعة الإعلانية الواحدة في كل سيناريو. */
  adsPerAdSet: Scenario;
  /** الصرف اليومي المفترض للمجموعة الإعلانية الواحدة في كل سيناريو. */
  dailyPerAdSet: Scenario;
  /** عدد الأيام التي يُعتبر بعدها الإعلان "مستمراً" (إشارة على أنه يحقق نتائج ويُموَّل). */
  sustainedDays: number;
}

export const DEFAULT_ASSUMPTIONS: BudgetAssumptions = {
  currency: "USD",
  adsPerAdSet: { low: 5, mid: 3, high: 2 },
  dailyPerAdSet: { low: 5, mid: 15, high: 40 },
  sustainedDays: 14,
};

export interface BudgetEstimate {
  currency: string;
  method: "reported" | "heuristic" | "mixed" | "insufficient";
  daily: Scenario;
  monthly: Scenario;
  confidence: { score: number; level: "منخفضة" | "متوسطة" | "مرتفعة"; reasons: string[] };
  signals: {
    totalAds: number;
    activeAds: number;
    newLast30Days: number;
    sustainedAds: number;
    avgRunningDays: number | null;
    reportedSpendAds: number;
    manualAds: number;
    platforms: Record<string, number>;
  };
  assumptions: BudgetAssumptions;
  methodology: string[];
  disclaimers: string[];
  generatedAt: string;
}

const DAY = 86_400_000;
const MONTH_DAYS = 30;

function round(n: number): number {
  if (n >= 100) return Math.round(n);
  return Math.round(n * 100) / 100;
}

function daysBetween(a: Date, b: Date): number {
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / DAY));
}

/** يتحقق من الافتراضات ويدمجها مع الافتراضي. يرمي خطأ عربي عند قيم غير منطقية. */
export function parseAssumptions(input: unknown): BudgetAssumptions {
  if (input === null || input === undefined || input === "") return DEFAULT_ASSUMPTIONS;
  const obj = typeof input === "string" ? JSON.parse(input) : input;
  const merged: BudgetAssumptions = {
    ...DEFAULT_ASSUMPTIONS,
    ...(obj as Partial<BudgetAssumptions>),
    adsPerAdSet: { ...DEFAULT_ASSUMPTIONS.adsPerAdSet, ...(obj as BudgetAssumptions).adsPerAdSet },
    dailyPerAdSet: {
      ...DEFAULT_ASSUMPTIONS.dailyPerAdSet,
      ...(obj as BudgetAssumptions).dailyPerAdSet,
    },
  };
  const { adsPerAdSet: a, dailyPerAdSet: d } = merged;
  for (const v of [a.low, a.mid, a.high, d.low, d.mid, d.high, merged.sustainedDays]) {
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) {
      throw new Error("كل قيم الافتراضات يجب أن تكون أرقاماً موجبة");
    }
  }
  if (!(d.low <= d.mid && d.mid <= d.high)) {
    throw new Error("الصرف اليومي للمجموعة يجب أن يكون: منخفض ≤ متوسط ≤ مرتفع");
  }
  if (!(a.low >= a.mid && a.mid >= a.high)) {
    throw new Error("عدد الإعلانات في المجموعة يجب أن يكون: منخفض ≥ متوسط ≥ مرتفع");
  }
  if (typeof merged.currency !== "string" || !/^[A-Z]{3}$/.test(merged.currency)) {
    throw new Error("رمز العملة يجب أن يكون 3 أحرف مثل USD");
  }
  return merged;
}

export function estimateBudget(
  ads: BudgetAdInput[],
  assumptions: BudgetAssumptions = DEFAULT_ASSUMPTIONS,
  opts: { now?: Date; dataAsOf?: Date | null } = {},
): BudgetEstimate {
  const now = opts.now ?? new Date();
  const methodology: string[] = [];
  const reasons: string[] = [];

  const active = ads.filter((a) => a.is_active && (!a.start_date || new Date(a.start_date) <= now));
  const platforms: Record<string, number> = {};
  for (const a of active) for (const p of a.platforms) platforms[p] = (platforms[p] ?? 0) + 1;

  const running = active
    .filter((a) => a.start_date)
    .map((a) => daysBetween(new Date(a.start_date!), now));
  const avgRunningDays = running.length
    ? Math.round(running.reduce((s, d) => s + d, 0) / running.length)
    : null;
  const sustained = running.filter((d) => d >= assumptions.sustainedDays).length;
  const newLast30 = ads.filter(
    (a) => a.start_date && now.getTime() - new Date(a.start_date).getTime() <= 30 * DAY,
  ).length;

  const reportedActive = active.filter((a) => a.spend_lower !== null || a.spend_upper !== null);
  const heuristicActive = active.filter((a) => a.spend_lower === null && a.spend_upper === null);

  const signals = {
    totalAds: ads.length,
    activeAds: active.length,
    newLast30Days: newLast30,
    sustainedAds: sustained,
    avgRunningDays,
    reportedSpendAds: reportedActive.length,
    manualAds: ads.filter((a) => a.source === "manual").length,
    platforms,
  };

  const disclaimers = [
    "هذه تقديرات وسيناريوهات وليست أرقام صرف حقيقية؛ لا يمكن معرفة ميزانية أي منافس الفعلية من البيانات العامة.",
    "عدد الإعلانات النشطة لا يساوي عدد الحملات أو المجموعات الإعلانية، وقد يعمل إعلان واحد بميزانية كبيرة أو عدة إعلانات بميزانية صغيرة.",
    "Meta لا تنشر بيانات الصرف للإعلانات التجارية خارج نطاق الإعلانات السياسية/القضايا، لذلك يعتمد التقدير غالباً على افتراضات قابلة للتعديل.",
  ];

  if (active.length === 0) {
    methodology.push(
      `لم تُرصد إعلانات نشطة ضمن ${ads.length} إعلان محفوظ، لذا لا يمكن بناء تقدير.`,
      "غياب الإعلانات النشطة في البيانات المتاحة لا يعني بالضرورة أن المنافس لا يصرف (قد لا تُرجعها الواجهة الرسمية).",
    );
    return {
      currency: assumptions.currency,
      method: "insufficient",
      daily: { low: 0, mid: 0, high: 0 },
      monthly: { low: 0, mid: 0, high: 0 },
      confidence: {
        score: 5,
        level: "منخفضة",
        reasons: ["لا توجد إعلانات نشطة مرصودة"],
      },
      signals,
      assumptions,
      methodology,
      disclaimers,
      generatedAt: now.toISOString(),
    };
  }

  // 1) الجزء المبلَّغ عنه رسمياً من Meta
  const reported: Scenario = { low: 0, mid: 0, high: 0 };
  const currencies = new Set<string>();
  for (const a of reportedActive) {
    const days = a.start_date ? daysBetween(new Date(a.start_date), now) : 1;
    const lo = (a.spend_lower ?? a.spend_upper ?? 0) / days;
    const hi = (a.spend_upper ?? a.spend_lower ?? 0) / days;
    reported.low += lo;
    reported.high += hi;
    reported.mid += (lo + hi) / 2;
    if (a.currency) currencies.add(a.currency);
  }
  if (reportedActive.length) {
    methodology.push(
      `${reportedActive.length} إعلان نشط يحمل نطاق صرف منشوراً من Meta؛ قُسم كل نطاق على عدد أيام تشغيل الإعلان للحصول على متوسط يومي، ثم جُمعت النطاقات: ${round(reported.low)}–${round(reported.high)} ${[...currencies].join("/") || ""} يومياً.`,
    );
    if (currencies.size > 1 || (currencies.size === 1 && !currencies.has(assumptions.currency))) {
      reasons.push("عملات الصرف المنشورة تختلف عن عملة الافتراضات؛ لم يُجرَ تحويل عملات");
    }
  }

  // 2) الجزء المقدَّر بالافتراضات
  const heuristic: Scenario = { low: 0, mid: 0, high: 0 };
  const n = heuristicActive.length;
  if (n > 0) {
    (["low", "mid", "high"] as const).forEach((s) => {
      const adSets = Math.ceil(n / assumptions.adsPerAdSet[s]);
      heuristic[s] = adSets * assumptions.dailyPerAdSet[s];
    });
    methodology.push(
      `${n} إعلان نشط بلا بيانات صرف: افتُرض أن كل ${assumptions.adsPerAdSet.low}/${assumptions.adsPerAdSet.mid}/${assumptions.adsPerAdSet.high} إعلانات تشترك في مجموعة إعلانية واحدة (منخفض/متوسط/مرتفع)، أي ${Math.ceil(n / assumptions.adsPerAdSet.low)}/${Math.ceil(n / assumptions.adsPerAdSet.mid)}/${Math.ceil(n / assumptions.adsPerAdSet.high)} مجموعة.`,
      `ضُرب عدد المجموعات في صرف يومي مفترض للمجموعة قدره ${assumptions.dailyPerAdSet.low}/${assumptions.dailyPerAdSet.mid}/${assumptions.dailyPerAdSet.high} ${assumptions.currency}، فكان الجزء المقدَّر ${round(heuristic.low)}/${round(heuristic.mid)}/${round(heuristic.high)} ${assumptions.currency} يومياً.`,
    );
  }

  const daily: Scenario = {
    low: round(reported.low + heuristic.low),
    mid: round(reported.mid + heuristic.mid),
    high: round(reported.high + heuristic.high),
  };
  const monthly: Scenario = {
    low: round(daily.low * MONTH_DAYS),
    mid: round(daily.mid * MONTH_DAYS),
    high: round(daily.high * MONTH_DAYS),
  };
  methodology.push(`الشهري = اليومي × ${MONTH_DAYS} يوماً، بافتراض استمرار نفس مستوى النشاط.`);

  // 3) درجة الثقة
  const reportedShare = reportedActive.length / active.length;
  let score = 10;
  score += Math.round(50 * reportedShare);
  if (reportedShare > 0) reasons.push(`${Math.round(reportedShare * 100)}% من الإعلانات النشطة لها نطاق صرف رسمي من Meta`);
  else reasons.push("لا توجد بيانات صرف رسمية؛ التقدير مبني على افتراضات فقط");
  const sampleBonus = Math.min(15, active.length);
  score += sampleBonus;
  if (active.length < 3) reasons.push("عيّنة صغيرة جداً من الإعلانات النشطة");
  if (running.length && sustained / running.length >= 0.5) {
    score += 10;
    reasons.push(`أغلب الإعلانات مستمرة منذ ${assumptions.sustainedDays} يوماً أو أكثر (إشارة على تمويل مستمر)`);
  }
  const asOf = opts.dataAsOf ?? null;
  if (asOf && now.getTime() - asOf.getTime() <= 7 * DAY) {
    score += 5;
  } else {
    reasons.push("البيانات لم تُحدَّث خلال آخر 7 أيام");
  }
  if (signals.manualAds > 0) reasons.push("بعض الإعلانات مُدخلة يدوياً وتعتمد دقتها على المُدخِل");
  if (reportedShare === 0) score = Math.min(score, 40);
  score = Math.max(5, Math.min(90, score));
  const level = score < 35 ? "منخفضة" : score < 65 ? "متوسطة" : "مرتفعة";

  const method = reportedActive.length === 0 ? "heuristic" : n === 0 ? "reported" : "mixed";

  return {
    currency: method === "reported" && currencies.size === 1 ? [...currencies][0] : assumptions.currency,
    method,
    daily,
    monthly,
    confidence: { score, level, reasons },
    signals,
    assumptions,
    methodology,
    disclaimers,
    generatedAt: now.toISOString(),
  };
}
