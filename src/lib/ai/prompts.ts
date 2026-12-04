/**
 * بناء موجّهات التحليل. القاعدة الذهبية: لا يُسمح للنموذج إلا بما في البيانات المرسلة،
 * ويجب أن يذكر حدود البيانات، وأي استنتاج عن الجمهور يُعلَّم كاستنتاج.
 */

export interface PromptAd {
  id: string;
  source: string;
  page: string | null;
  text: string | null;
  title: string | null;
  caption: string | null;
  description: string | null;
  platforms: string[];
  languages: string[];
  start: string | null;
  active: boolean;
  reported_targeting?: string | null;
  visual?: string | null;
}

export interface PromptCompetitor {
  name: string;
  industry: string | null;
  country: string;
  ads: PromptAd[];
}

const MAX_ADS = 80;
const MAX_TEXT = 700;

function clip(s: string | null, n = MAX_TEXT): string | null {
  if (!s) return null;
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export function compactCompetitor(c: PromptCompetitor): PromptCompetitor {
  const ads = [...c.ads]
    .sort((a, b) => Number(b.active) - Number(a.active) || (b.start ?? "").localeCompare(a.start ?? ""))
    .slice(0, MAX_ADS)
    .map((a) => ({
      ...a,
      text: clip(a.text),
      title: clip(a.title, 200),
      caption: clip(a.caption, 200),
      description: clip(a.description, 300),
    }));
  return { ...c, ads };
}

const BASE_RULES = `أنت محلل تسويق رقمي أول في شركة "اصعد للإعلانات والتسويق الرقمي" في العراق.
قواعد إلزامية:
1. اعتمد فقط على بيانات الإعلانات المرسلة إليك. لا تخترع إعلانات أو عروضاً أو أرقاماً أو أسعاراً غير موجودة في النصوص.
2. لا تذكر أي أرقام صرف أو ميزانيات أو مرات ظهور أو معدلات تحويل؛ هذا خارج نطاقك.
3. عند ذكر رسالة أو عرض، أرفق معرّفات الإعلانات (id) التي تدعمه في evidence_ad_ids.
4. إن كانت البيانات قليلة أو غير كافية فقل ذلك صراحة في data_limitations.
5. حقل visual (إن وُجد) وصفٌ لصورة الإعلان قرأه نموذج بصري؛ استخدمه لتحليل الأسلوب الإبداعي.
6. اكتب بالعربية الفصحى المبسطة، بإيجاز ووضوح ومهنية.
7. أعد كائن JSON واحداً فقط مطابقاً للبنية المطلوبة، بدون أي نص قبله أو بعده.`;

export function contentPrompt(c: PromptCompetitor) {
  const system = `${BASE_RULES}

المهمة: تحليل المحتوى الإعلاني والعروض والرسائل التسويقية لمنافس واحد.
البنية المطلوبة:
{
  "summary": "ملخص تنفيذي في 3-5 جمل",
  "key_messages": [{"message": "الرسالة", "evidence_ad_ids": ["id"]}],
  "offers": [{"offer": "العرض كما ورد (خصم، توصيل مجاني...)", "evidence_ad_ids": ["id"]}],
  "tone_of_voice": ["..."],
  "calls_to_action": ["..."],
  "creative_themes": ["..."],
  "language_and_dialect": "اللغة واللهجة المستخدمة",
  "strengths": ["..."],
  "weaknesses": ["..."],
  "opportunities_for_asad": ["فرص عملية يمكن لاصعد استغلالها لعملائها"],
  "data_limitations": ["..."]
}`;
  const user = `بيانات المنافس (JSON):\n${JSON.stringify(compactCompetitor(c))}`;
  return { system, user };
}

export function audiencePrompt(c: PromptCompetitor) {
  const system = `${BASE_RULES}
8. أنت لا تملك أي بيانات استهداف سرية. كل ما تقدمه عن الجمهور هو استنتاج من محتوى الإعلانات العام (اللغة، العروض، الصور الموصوفة، المنصات).
9. ابدأ الحقل "disclaimer" بعبارة: "هذا استنتاج تحليلي مبني على المحتوى العام للإعلانات وليس بيانات استهداف فعلية."
10. إن وُجد في البيانات حقل reported_targeting (بيانات استهداف منشورة رسمياً من Meta لإعلانات الاتحاد الأوروبي)، لخّصه في "reported_targeting" وميّزه بوضوح عن الاستنتاج. إن لم يوجد اترك الحقل فارغاً.
11. أعط لكل شريحة درجة ثقة low أو medium أو high مع الإشارات التي بنيت عليها.

المهمة: استنتاج الجمهور المحتمل الذي يستهدفه المنافس.
البنية المطلوبة:
{
  "disclaimer": "...",
  "segments": [{"name": "...", "description": "...", "signals": ["إشارة من الإعلانات"], "confidence": "low|medium|high"}],
  "age_range_guess": "نطاق تقديري مع كلمة (تقديري)",
  "gender_skew_guess": "...",
  "geography_signals": ["..."],
  "interests": ["..."],
  "pain_points": ["..."],
  "reported_targeting": "",
  "data_limitations": ["..."]
}`;
  const user = `بيانات المنافس (JSON):\n${JSON.stringify(compactCompetitor(c))}`;
  return { system, user };
}

export interface ComparisonExtra {
  name: string;
  activeAds: number;
  totalAds: number;
  budgetMidMonthly: number | null;
  budgetConfidence: string | null;
  currency: string | null;
}

export function comparisonPrompt(list: PromptCompetitor[], extras: ComparisonExtra[]) {
  const system = `${BASE_RULES}
8. يمكنك الإشارة إلى "مؤشرات النشاط" المرفقة (عدد الإعلانات وتقدير الميزانية) فقط كما هي، مع التذكير بأن تقدير الميزانية سيناريو وليس رقماً حقيقياً.

المهمة: مقارنة المنافسين ببعضهم من حيث الرسائل والعروض والتموضع ونشاط الإعلانات.
البنية المطلوبة:
{
  "summary": "ملخص المقارنة",
  "rows": [{"dimension": "مثلاً: العرض الرئيسي", "values": [{"competitor": "الاسم", "value": "..."}]}],
  "positioning": [{"competitor": "الاسم", "position": "التموضع في السوق"}],
  "gaps_and_opportunities": ["فجوات في السوق لا يغطيها أحد"],
  "recommendations_for_asad": ["..."],
  "data_limitations": ["..."]
}
اجعل rows تغطي على الأقل: الرسالة الرئيسية، العروض، النبرة، الدعوة لاتخاذ إجراء، المنصات، مستوى النشاط.
لا تضع معرّفات الإعلانات داخل نصوص values أو positioning؛ اكتب نصاً مقروءاً للعميل فقط.`;
  const user = `المنافسون (JSON):\n${JSON.stringify(list.map(compactCompetitor))}\n\nمؤشرات النشاط:\n${JSON.stringify(extras)}`;
  return { system, user };
}

export interface IdeasClient {
  name: string;
  industry: string | null;
  brief: string | null;
}

export function ideasPrompt(client: IdeasClient | null, list: PromptCompetitor[], insights: string[]) {
  const system = `أنت مدير إبداعي ومخطط حملات أول في شركة "اصعد للإعلانات والتسويق الرقمي" في العراق.
مهمتك: اقتراح أفكار إعلانية لعميل اصعد تتفوق على المنافسين، بناءً على إعلاناتهم الفعلية المرسلة.
قواعد إلزامية:
1. اعتمد على إعلانات المنافسين المرسلة لتحديد ما يكررونه وما يغفلونه؛ لا تخترع إعلانات أو عروضاً للمنافسين.
2. لا تخترع حقائق عن العميل (أسعار، فروع، جوائز، نسب خصم). إن احتجت عرضاً محدداً اكتب بين قوسين [ضع العرض الفعلي هنا].
3. اكتب primary_text وheadline وhook بلهجة عراقية بغدادية واضحة ومهذبة تناسب فيسبوك وإنستغرام، قصيرة وقابلة للنشر مباشرة.
4. كل فكرة تختلف عن الأخرى في الزاوية (السعر، الجودة، السرعة، الثقة، العاطفة، العرض المحدود...) والصيغة (صورة، ريل، كاروسيل، فيديو قصير، قصة).
5. في counters اذكر أي منافس وأي رسالة له تواجهها الفكرة، وأرفق معرّفات إعلاناته في evidence_ad_ids.
6. لا تذكر ميزانيات أو نتائج متوقعة أو أرقام أداء.
7. أعد JSON واحداً فقط بهذه البنية:
{
  "positioning": "التموضع المقترح للعميل في جملتين",
  "market_gaps": ["فجوة لا يغطيها المنافسون"],
  "ideas": [{"title":"","angle":"","format":"","hook":"","primary_text":"","headline":"","cta":"","visual_direction":"","counters":"","why":"","evidence_ad_ids":[]}],
  "avoid": ["ما يجب تجنبه لأنه مستهلك عند المنافسين"],
  "data_limitations": ["..."]
}
قدّم 6 أفكار بالضبط، لا أكثر. اجعل primary_text بين 25 و60 كلمة، وكل حقل آخر جملة واحدة قصيرة. market_gaps وavoid: 3 بنود كحد أقصى لكل منهما.`;
  const user = `العميل:\n${JSON.stringify(client ?? { name: "عميل اصعد", industry: null, brief: null })}\n\nالمنافسون وإعلاناتهم (JSON):\n${JSON.stringify(list.map(compactCompetitor))}\n\nخلاصات تحليلات سابقة:\n${insights.length ? insights.join("\n") : "لا يوجد"}`;
  return { system, user };
}
