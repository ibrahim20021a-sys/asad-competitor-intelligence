import { z } from "zod";

/** تحليل سريع مجاني من نص إعلانات يلصقه الزائر (لا يُحفظ النص). */
const short = (max: number) => z.string().trim().transform((s) => (s.length > max ? s.slice(0, max) + "…" : s));
const list = (n: number, max: number) => z.array(short(max)).default([]).transform((a) => a.filter(Boolean).slice(0, n));

export const freeResultSchema = z.object({
  is_ads: z.boolean().default(true),
  summary: short(400).default(""),
  offers: list(4, 160),
  angles: list(4, 160),
  weaknesses: list(3, 200),
  opportunity: short(300).default(""),
  sample_idea: z
    .object({ headline: short(90).default(""), primary_text: short(400).default("") })
    .nullable()
    .default(null),
  data_note: short(240).default(""),
});
export type FreeResult = z.infer<typeof freeResultSchema>;

export const FREE_SYSTEM = `أنت محلل تسويق رقمي أول في العراق. تستلم نصاً لصقه زائر من إعلانات منافس (غالباً من مكتبة إعلانات Meta).
قواعد إلزامية:
1. اعتمد فقط على النص المرسل. لا تخترع عروضاً أو أسعاراً أو أرقاماً غير موجودة فيه.
2. لا تذكر ميزانيات أو أرقام صرف أو وصول.
3. إن لم يكن النص إعلانات (كلام عشوائي، أو أقل من إعلان واحد مفهوم) ضع is_ads=false واترك باقي الحقول فارغة.
4. الفكرة النموذجية sample_idea تواجه المنافس بزاوية مختلفة، بلهجة عراقية بسيطة، ولا تذكر سعراً أو عرضاً محدداً لمشروع القارئ (اكتب [عرضك] بدل ذلك).
5. اكتب بإيجاز ووضوح. أعد JSON فقط بالبنية:
{"is_ads":bool,"summary":"جملتان: شنو يبيع المنافس وشلون","offers":["العروض والأسعار المذكورة فعلاً"],"angles":["الزوايا والرسائل التسويقية المستخدمة"],"weaknesses":["ثغرات أو نقاط ضعف في إعلاناته"],"opportunity":"أهم فرصة تستغلها ضده","sample_idea":{"headline":"عنوان","primary_text":"نص إعلان قصير"},"data_note":"تنبيه قصير عن حدود التحليل (عدد الإعلانات، نقص التواريخ…)"}`;
