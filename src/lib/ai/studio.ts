import { z } from "zod";

/** أدوات ستوديو الذكاء الاصطناعي: الموجّهات وبنى المخرجات. */

export type StudioTool = "copy" | "video" | "image" | "calendar";

export const TOOL_LABELS: Record<StudioTool, string> = {
  copy: "كاتب الإعلانات",
  video: "سيناريو فيديو وريلز",
  image: "تصميم صورة إعلان",
  calendar: "تقويم المحتوى الشهري",
};

export const DIALECTS = ["عراقية", "خليجية", "مصرية", "شامية", "فصحى مبسطة", "English"] as const;
export const TONES = ["ودّي", "حماسي", "فاخر", "مضحك", "رسمي"] as const;
export const PLATFORMS = ["فيسبوك وإنستغرام", "تيك توك", "سناب شات", "واتساب"] as const;

export const briefSchema = z.object({
  business: z.string().trim().min(2, "اكتب اسم المشروع").max(120),
  product: z.string().trim().min(3, "اكتب شنو تبيع أو تعلن عنه").max(800),
  audience: z.string().trim().max(300).optional().default(""),
  offer: z.string().trim().max(300).optional().default(""),
  dialect: z.enum(DIALECTS).default("عراقية"),
  tone: z.enum(TONES).default("ودّي"),
  platform: z.enum(PLATFORMS).default("فيسبوك وإنستغرام"),
  notes: z.string().trim().max(500).optional().default(""),
});
export type Brief = z.infer<typeof briefSchema>;

export const optionsSchema = z.object({
  variants: z.coerce.number().int().min(2).max(6).default(4),
  duration: z.coerce.number().int().refine((n) => [15, 30, 60].includes(n)).default(30),
  aspect: z.enum(["1:1", "4:5", "9:16", "16:9"]).default("1:1"),
  style: z.string().trim().max(200).optional().default(""),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  perWeek: z.coerce.number().int().refine((n) => [3, 5, 7].includes(n)).default(3),
});
export type StudioOptions = z.infer<typeof optionsSchema>;

const s = (max: number) => z.coerce.string().trim().transform((v) => (v.length > max ? v.slice(0, max) + "…" : v));
const arr = <T extends z.ZodTypeAny>(item: T, n: number) => z.array(item).default([]).transform((a) => a.slice(0, n));

export const copyResultSchema = z.object({
  variants: arr(
    z.object({
      angle: s(80).default(""),
      headline: s(120).default(""),
      primary_text: s(1200).default(""),
      description: s(160).default(""),
      cta: s(40).default(""),
      hashtags: arr(s(40), 8),
    }),
    6,
  ),
  tips: arr(s(200), 4),
});

export const videoResultSchema = z.object({
  title: s(120).default(""),
  hook: s(200).default(""),
  scenes: arr(
    z.object({
      seconds: s(20).default(""),
      visual: s(300).default(""),
      voiceover: s(300).default(""),
      on_screen_text: s(120).default(""),
    }),
    12,
  ),
  cta: s(160).default(""),
  caption: s(600).default(""),
  music: s(160).default(""),
  filming_tips: arr(s(200), 5),
});

export const imagePlanSchema = z.object({
  prompt_en: s(1500),
  overlay_headline: s(80).default(""),
  overlay_sub: s(120).default(""),
  caption: s(600).default(""),
});

export const calendarResultSchema = z.object({
  theme: s(200).default(""),
  weeks: arr(
    z.object({
      week: z.coerce.number().int().default(1),
      focus: s(160).default(""),
      posts: arr(
        z.object({
          day: s(40).default(""),
          format: s(30).default(""),
          idea: s(240).default(""),
          caption: s(500).default(""),
          hashtags: arr(s(40), 6),
        }),
        7,
      ),
    }),
    5,
  ),
  notes: arr(s(200), 4),
});

export type CopyResult = z.infer<typeof copyResultSchema>;
export type VideoResult = z.infer<typeof videoResultSchema>;
export type ImagePlan = z.infer<typeof imagePlanSchema>;
export type CalendarResult = z.infer<typeof calendarResultSchema>;

const RULES = `أنت كاتب إعلانات ومدير إبداعي أول في شركة "اصعد للإعلانات والتسويق الرقمي" في العراق.
قواعد إلزامية:
1. لا تخترع أسعاراً أو خصومات أو عروضاً أو أرقاماً أو جوائز غير مذكورة في معلومات المشروع. إن احتجت عرضاً غير معطى فاكتب [عرضك] أو [السعر] بين قوسين ليملأه المستخدم.
2. لا تدّعِ نتائج مضمونة أو ادعاءات صحية/طبية أو مقارنات مسيئة بأسماء منافسين.
3. اكتب باللهجة المطلوبة بشكل طبيعي كما يكتبها أهلها على السوشيال ميديا، وبالنبرة المطلوبة.
4. إن أُعطيت إعلانات منافس، فاستخدمها لتتميّز عنه بزاوية مختلفة؛ لا تنسخ عباراته.
5. أعد كائن JSON واحداً فقط مطابقاً للبنية المطلوبة.`;

function briefText(b: Brief, competitor: string | null): string {
  return [
    `المشروع: ${b.business}`,
    `شنو يبيع / موضوع الإعلان: ${b.product}`,
    b.offer ? `العرض الحالي (حسب المستخدم): ${b.offer}` : "العرض الحالي: غير محدد — لا تخترع عرضاً",
    b.audience ? `الجمهور: ${b.audience}` : "",
    b.dialect === "English"
      ? `اللغة: الإنكليزية — اكتب كل النصوص الموجهة للجمهور (العناوين، النصوص، الكابشن، الكلام) بالإنكليزية · النبرة: ${b.tone} · المنصة: ${b.platform}`
      : `اللهجة: ${b.dialect} · النبرة: ${b.tone} · المنصة: ${b.platform}`,
    b.notes ? `ملاحظات: ${b.notes}` : "",
    competitor ? `\nإعلانات منافس للتميّز عنه (للاستلهام فقط):\n${competitor}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function copyPrompt(b: Brief, o: StudioOptions, competitor: string | null) {
  return {
    system: `${RULES}
المهمة: اكتب ${o.variants} نسخ إعلانية مختلفة، كل نسخة بزاوية مختلفة (مثلاً: المشكلة والحل، الدليل الاجتماعي، الاستعجال، الفائدة المباشرة، القصة، السؤال).
مناسبة لمنصة ${b.platform}: نص أساسي بين 2 و6 أسطر، عنوان قصير جذاب، وصف قصير، وزر دعوة واضح.
البنية:
{"variants":[{"angle":"اسم الزاوية","headline":"","primary_text":"","description":"","cta":"","hashtags":["#..."]}],"tips":["نصائح قصيرة للنشر والاستهداف"]}`,
    user: briefText(b, competitor),
    maxTokens: 6000,
  };
}

export function videoPrompt(b: Brief, o: StudioOptions, competitor: string | null) {
  return {
    system: `${RULES}
المهمة: اكتب سيناريو فيديو إعلاني قصير (${o.duration} ثانية) لمنصة ${b.platform}، عمودي 9:16، يصوّره صاحب المشروع بالموبايل.
أول 3 ثوانٍ خطّاف قوي يوقف التمرير. قسّمه من 4 إلى 7 مشاهد بتوقيتات واضحة تغطي المدة كاملة، ولكل مشهد: شنو يظهر بالصورة، الكلام الصوتي باللهجة المطلوبة، والنص على الشاشة.
البنية:
{"title":"","hook":"جملة الخطّاف","scenes":[{"seconds":"0-3","visual":"","voiceover":"","on_screen_text":""}],"cta":"","caption":"كابشن المنشور","music":"نوع الموسيقى المقترح","filming_tips":["نصائح تصوير عملية"]}`,
    user: briefText(b, competitor),
    maxTokens: 5000,
  };
}

export function imagePlanPrompt(b: Brief, o: StudioOptions) {
  return {
    system: `${RULES}
المهمة: صمّم فكرة صورة إعلانية واحدة. اكتب وصفاً تفصيلياً بالإنجليزية (prompt_en) لنموذج توليد صور:
- صورة إعلانية احترافية واقعية، إضاءة استوديو أو طبيعية، تكوين نظيف مع مساحة فارغة لإضافة نص لاحقاً.
- بدون أي كتابة أو حروف أو شعارات أو علامات تجارية داخل الصورة (No text, no letters, no logos).
- بدون وجوه أشخاص حقيقيين معروفين.
- نسبة الأبعاد ${o.aspect}.${o.style ? ` الأسلوب المطلوب: ${o.style}.` : ""}
ثم اقترح عنواناً قصيراً ونصاً فرعياً بالعربية يضيفهما المستخدم فوق الصورة، وكابشن للمنشور.
البنية: {"prompt_en":"","overlay_headline":"","overlay_sub":"","caption":""}`,
    user: briefText(b, null),
    maxTokens: 2000,
  };
}

export function calendarPrompt(b: Brief, o: StudioOptions, monthLabel: string) {
  return {
    system: `${RULES}
المهمة: خطة محتوى لشهر ${monthLabel} على ${b.platform}: 4 أسابيع، ${o.perWeek} منشورات بالأسبوع.
نوّع الأشكال (ريلز، صورة، كاروسيل، ستوري) والأهداف (توعية، ثقة، تفاعل، بيع). راعِ المناسبات المعروفة بالعراق والمنطقة في هذا الشهر إن وُجدت، بدون اختراع تواريخ غير مؤكدة.
الكابشن قصير (سطرين إلى أربعة) باللهجة المطلوبة.
البنية:
{"theme":"فكرة الشهر","weeks":[{"week":1,"focus":"هدف الأسبوع","posts":[{"day":"السبت","format":"ريلز","idea":"","caption":"","hashtags":["#..."]}]}],"notes":["نصائح"]}`,
    user: briefText(b, null),
    maxTokens: 12000,
  };
}

export function itemTitle(tool: StudioTool, b: Brief, extra = ""): string {
  return `${TOOL_LABELS[tool]} — ${b.business}${extra ? ` (${extra})` : ""}`.slice(0, 200);
}
