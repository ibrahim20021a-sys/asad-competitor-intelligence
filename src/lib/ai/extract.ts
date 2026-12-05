/**
 * استخراج الإعلانات من (1) نص منسوخ من مكتبة الإعلانات، و(2) صورة إعلان.
 * القاعدة: لا نقبل أي نص لم يرد فعلاً في المصدر. كل نتيجة من الذكاء الاصطناعي تمر بتحقق حتمي.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// أدوات مشتركة
// ---------------------------------------------------------------------------

/** تطبيع للمقارنة: إزالة التشكيل والتطويل، توحيد الألف/الياء/التاء المربوطة والأرقام. */
export function normalizeForMatch(s: string): string {
  return s
    .normalize("NFKC")
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .toLowerCase();
}

function words(s: string): string[] {
  return normalizeForMatch(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1);
}

/** نسبة كلمات النص المستخرج الموجودة فعلاً في المصدر (0..1). */
export function sourceCoverage(extracted: string, source: string): number {
  const ex = words(extracted);
  if (ex.length === 0) return 0;
  const src = new Set(words(source));
  return ex.filter((w) => src.has(w)).length / ex.length;
}

// ---------------------------------------------------------------------------
// (1) اللصق الجماعي من مكتبة الإعلانات
// ---------------------------------------------------------------------------

const ID_LABEL =
  "(?:Library\\s*ID|Ad\\s*ID|معرّف المكتبة|معرف المكتبة|رقم المكتبة|معرّف الإعلان|معرف الإعلان|ID المكتبة)";
export const LIBRARY_ID_RE = new RegExp(`${ID_LABEL}\\s*[:：#]?\\s*(\\d{6,25})`, "giu");

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  "يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4, "ابريل": 4, "مايو": 5, "يونيو": 6, "يوليو": 7, "أغسطس": 8, "اغسطس": 8,
  "سبتمبر": 9, "أكتوبر": 10, "اكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12,
  "كانون الثاني": 1, "شباط": 2, "آذار": 3, "اذار": 3, "نيسان": 4, "أيار": 5, "ايار": 5, "حزيران": 6, "تموز": 7, "آب": 8, "اب": 8,
  "أيلول": 9, "ايلول": 9, "تشرين الأول": 10, "تشرين الاول": 10, "تشرين الثاني": 11, "كانون الأول": 12, "كانون الاول": 12,
};

function iso(y: number, m: number, d: number): string | null {
  if (!(y > 2000 && y < 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/** يلتقط تاريخ «بدأ العرض» من نص إعلان واحد (إنجليزي أو عربي). */
export function extractStartDate(chunk: string): string | null {
  const t = chunk.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  let m = t.match(/Started running on\s+([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})/i);
  if (m) return iso(+m[3], MONTHS[m[1].toLowerCase()] ?? 0, +m[2]);
  m = t.match(/Started running on\s+(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})/i);
  if (m) return iso(+m[3], MONTHS[m[2].toLowerCase()] ?? 0, +m[1]);
  m = t.match(/(?:بدأ|بدء)[^\n\d]{0,25}?(\d{1,2})\s+([؀-ۿ]+(?:\s+[؀-ۿ]+)?)\s+(\d{4})/u);
  if (m) {
    const name = m[2].trim();
    const month = MONTHS[name] ?? MONTHS[name.split(/\s+/)[0]];
    if (month) return iso(+m[3], month, +m[1]);
  }
  m = t.match(/(?:Started running on|First shown:?|بدأ[^\n\d]{0,25}?|أول ظهور:?)\s*(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/iu);
  if (m) return iso(+m[1], +m[2], +m[3]);
  return labeledDate(t, "(?:First shown|أول ظهور)");
}

/** تاريخ بعد عنوان (مثل First shown / Last shown): YYYY/MM/DD، أو D/M/YYYY، أو Mon D, YYYY. */
export function labeledDate(text: string, label: string): string | null {
  const t = text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  let m = t.match(new RegExp(`${label}:?\\s*(\\d{4})[-/.](\\d{1,2})[-/.](\\d{1,2})`, "i"));
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = t.match(new RegExp(`${label}:?\\s*(\\d{1,2})[/.-](\\d{1,2})[/.-](\\d{4})`, "i"));
  if (m) {
    const a = +m[1], b = +m[2];
    // اليوم أكبر من 12 يحسم الترتيب؛ وإلا نفترض شهر/يوم (واجهة تيك توك الإنكليزية)
    return a > 12 ? iso(+m[3], b, a) : iso(+m[3], a, b);
  }
  m = t.match(new RegExp(`${label}:?\\s*([A-Za-z]+)\\.?\\s+(\\d{1,2}),?\\s+(\\d{4})`, "i"));
  if (m) return iso(+m[3], MONTHS[m[1].toLowerCase()] ?? 0, +m[2]);
  m = t.match(new RegExp(`${label}:?\\s*(\\d{1,2})\\s+([A-Za-z]+)\\.?,?\\s+(\\d{4})`, "i"));
  if (m) return iso(+m[3], MONTHS[m[2].toLowerCase()] ?? 0, +m[1]);
  return null;
}

export interface PastedAdCandidate {
  ad_archive_id: string | null;
  body: string;
  link_title: string | null;
  start_date: string | null;
  is_active: boolean;
  platforms: string[];
}

export interface ParseOutcome {
  candidates: PastedAdCandidate[];
  dropped: { reason: string; preview: string }[];
}

const PLATFORM_WORDS: [RegExp, string][] = [
  [/facebook|فيسبوك|فيس بوك/i, "facebook"],
  [/instagram|إنستغرام|انستغرام|انستقرام/i, "instagram"],
  [/messenger|ماسنجر/i, "messenger"],
  [/audience network/i, "audience_network"],
  [/threads|ثريدز/i, "threads"],
  [/tiktok|تيك ?توك/i, "tiktok"],
];

const STATUS_LINE = /^(active|inactive|نشط|غير نشط|متوقف)$/i;
const SPONSORED_LINE = /^(sponsored|ممول|مُموَّل|إعلان ممول)$/i;
const ID_LINE = new RegExp(`${ID_LABEL}\\s*[:：#]?\\s*(\\d{6,25})`, "iu");

/**
 * تقسيم حتمي حسب «معرّف المكتبة» على مستوى الأسطر: كل إعلان يبدأ من سطر حالته (نشط/غير نشط)
 * إن وُجد قبل سطر المعرّف، وينتهي قبل سطر حالة الإعلان التالي — فلا يتسرب نص إعلان إلى آخر.
 */
export function splitByLibraryId(raw: string): { id: string; chunk: string }[] {
  const lines = raw.split(/\r?\n/);
  const idIdx: { i: number; id: string }[] = [];
  lines.forEach((l, i) => {
    const m = l.match(ID_LINE);
    if (m) idIdx.push({ i, id: m[1] });
  });
  const startOf = (i: number) => (i > 0 && STATUS_LINE.test(lines[i - 1].trim()) ? i - 1 : i);
  return idIdx.map(({ i, id }, k) => {
    const from = startOf(i);
    const to = k + 1 < idIdx.length ? startOf(idIdx[k + 1].i) : lines.length;
    return { id, chunk: lines.slice(from, to).join("\n") };
  });
}

const BOILERPLATE = [
  /^(active|inactive|نشط|غير نشط|متوقف)$/i,
  /library\s*id|معرّ?ف المكتبة|رقم المكتبة/i,
  /started running|بدأ (?:عرض|تشغيل)/i,
  /^platforms?$|^المنصات$/i,
  /see (?:ad|summary) details|عرض تفاصيل|this ad has multiple versions|لهذا الإعلان عدة إصدارات/i,
  /^sponsored$|^ممول$|^مُموَّل$/i,
  /open drop-?down|^…$|^\.\.\.$/i,
  /^(learn more|send message|shop now|sign up|book now|contact us|call now|order now|send whatsapp message|إرسال رسالة|معرفة المزيد|تسوق الآن|اطلب الآن|احجز الآن|اتصل الآن|إرسال رسالة واتساب)$/i,
  /^[a-z0-9.-]+\.[a-z]{2,}$/i,
];

/** بديل بدون ذكاء اصطناعي: نص الإعلان = الأسطر بعد «Sponsored/ممول» (يتخطى اسم الصفحة) بعد حذف عناصر الواجهة. */
export function heuristicParse(raw: string): PastedAdCandidate[] {
  return splitByLibraryId(raw)
    .map(({ id, chunk }) => {
      const lines = chunk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const sp = lines.findIndex((l) => SPONSORED_LINE.test(l));
      const region = sp >= 0 ? lines.slice(sp + 1) : lines;
      const bodyLines = region.filter((l) => !BOILERPLATE.some((re) => re.test(l)) && l.length > 2);
      const platforms = PLATFORM_WORDS.filter(([re]) => re.test(chunk)).map(([, p]) => p);
      const first = lines[0] ?? "";
      const inactive = /^(inactive|غير نشط|متوقف)$/i.test(first);
      return {
        ad_archive_id: id,
        body: bodyLines.join("\n").slice(0, 5000),
        link_title: null,
        start_date: extractStartDate(chunk),
        is_active: !inactive,
        platforms,
      };
    })
    .filter((c) => c.body.length >= 3);
}

export const aiPastedAdsSchema = z.object({
  ads: z
    .array(
      z.object({
        library_id: z.string().nullable().catch(null),
        body: z.string().catch(""),
        headline: z.string().nullable().catch(null),
        start_date: z.string().nullable().catch(null),
        is_active: z.boolean().catch(true),
        platforms: z.array(z.string()).catch([]),
      }),
    )
    .catch([]),
});

export const PASTE_SYSTEM = `أنت أداة استخراج بيانات دقيقة. ستتلقى نصاً منسوخاً من صفحة «مكتبة إعلانات Meta» أو «مكتبة إعلانات تيك توك» لمعلن واحد.
استخرج كل إعلان منفصل كما هو. قواعد صارمة:
- انسخ نص الإعلان (body) والعنوان (headline) حرفياً كما وردا في النص، بدون إعادة صياغة أو ترجمة أو تلخيص.
- لا تضف أي إعلان أو كلمة غير موجودة في النص.
- library_id: الرقم الذي يلي «Library ID» أو «Ad ID» أو «معرّف المكتبة» حرفياً، أو null.
- start_date بصيغة YYYY-MM-DD من «Started running on» أو «بدأ العرض» أو «First shown» (تيك توك)، أو null.
- is_active: false فقط إذا ذُكر Inactive أو «غير نشط»، أو في تيك توك إذا كان «Last shown» تاريخاً قديماً واضحاً قبل أكثر من 7 أيام من أحدث تاريخ في النص.
- platforms: من بين facebook, instagram, messenger, audience_network, threads, tiktok إن ذُكرت (إعلانات مكتبة تيك توك = tiktok).
- تجاهل عناصر الواجهة (See ad details, Sponsored, أزرار مثل Learn more) واسم الصفحة.
أعد JSON فقط: {"ads":[{"library_id":"...","body":"...","headline":null,"start_date":"2026-11-15","is_active":true,"platforms":["instagram"]}]}`;

const KNOWN_PLATFORMS = new Set(["facebook", "instagram", "messenger", "audience_network", "threads", "whatsapp", "tiktok"]);

/**
 * يتحقق من مخرجات الذكاء الاصطناعي مقابل النص الأصلي:
 * - المعرّف يجب أن يظهر حرفياً في النص.
 * - 85% على الأقل من كلمات النص المستخرج يجب أن تكون موجودة في المصدر.
 * - التاريخ يجب أن يكون صالحاً وغير مستقبلي.
 */
export function verifyAiPasted(raw: string, data: unknown, now = new Date()): ParseOutcome {
  const parsed = aiPastedAdsSchema.parse(data);
  const ids = new Set(splitByLibraryId(raw).map((x) => x.id));
  const seen = new Set<string>();
  const out: ParseOutcome = { candidates: [], dropped: [] };
  for (const a of parsed.ads) {
    const body = (a.body ?? "").trim();
    const preview = body.slice(0, 80);
    if (body.length < 3) {
      out.dropped.push({ reason: "بلا نص", preview });
      continue;
    }
    const id = a.library_id && /^\d{6,25}$/.test(a.library_id.trim()) ? a.library_id.trim() : null;
    if (id && !ids.has(id) && !raw.includes(id)) {
      out.dropped.push({ reason: "معرّف غير موجود في النص الأصلي", preview });
      continue;
    }
    const cov = sourceCoverage(body + " " + (a.headline ?? ""), raw);
    if (cov < 0.85) {
      out.dropped.push({ reason: `نص لا يطابق المصدر (${Math.round(cov * 100)}%)`, preview });
      continue;
    }
    const key = id ?? normalizeForMatch(body).slice(0, 120);
    if (seen.has(key)) continue;
    seen.add(key);
    let start: string | null = null;
    if (a.start_date && /^\d{4}-\d{2}-\d{2}$/.test(a.start_date)) {
      const d = new Date(a.start_date + "T00:00:00Z");
      if (!Number.isNaN(d.getTime()) && d.getTime() <= now.getTime() + 86_400_000) start = a.start_date;
    }
    out.candidates.push({
      ad_archive_id: id,
      body: body.slice(0, 5000),
      link_title: a.headline?.trim() ? a.headline.trim().slice(0, 300) : null,
      start_date: start,
      is_active: a.is_active,
      platforms: [...new Set(a.platforms.map((p) => p.toLowerCase().trim()))].filter((p) => KNOWN_PLATFORMS.has(p)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// (2) صورة الإعلان
// ---------------------------------------------------------------------------

export const creativeSchema = z.object({
  ad_text: z.string().catch(""),
  headline: z.string().nullable().catch(null),
  offer: z.string().nullable().catch(null),
  cta: z.string().nullable().catch(null),
  language: z.string().nullable().catch(null),
  visual: z
    .object({
      description: z.string().catch(""),
      dominant_colors: z.array(z.string()).catch([]),
      style: z.string().catch(""),
      people: z.string().nullable().catch(null),
      product_focus: z.string().nullable().catch(null),
      format: z.string().nullable().catch(null),
    })
    .catch({ description: "", dominant_colors: [], style: "", people: null, product_focus: null, format: null }),
  quality_notes: z.array(z.string()).catch([]),
});

export type CreativeAnalysis = z.infer<typeof creativeSchema>;

export const IMAGE_SYSTEM = `أنت محلل إعلانات بصري في شركة تسويق عراقية. ستتلقى صورة (لقطة شاشة) لإعلان على فيسبوك أو إنستغرام.
قواعد صارمة:
- ad_text: انسخ كل النص المكتوب الظاهر في الصورة وفي نص المنشور حرفياً كما هو، بلغته الأصلية. لا تخترع نصاً غير مقروء؛ إن تعذرت القراءة اكتب ما تقرؤه فقط.
- headline / offer / cta: كما تظهر في الصورة حرفياً، أو null إن لم تظهر.
- visual: صف ما تراه فعلاً فقط (المنتج، الأشخاص، الألوان الغالبة، الأسلوب: صورة حقيقية/تصميم جرافيك/فيديو مصغّر، الصيغة: مربع/عمودي/أفقي).
- quality_notes: 2-4 ملاحظات مهنية قصيرة عن قوة/ضعف التصميم (وضوح العرض، التباين، ازدحام النص، وضوح الدعوة لاتخاذ إجراء).
- لا تذكر أي أرقام صرف أو أداء.
اكتب الوصف والملاحظات بالعربية. أعد JSON فقط بهذه البنية:
{"ad_text":"","headline":null,"offer":null,"cta":null,"language":"ar","visual":{"description":"","dominant_colors":[],"style":"","people":null,"product_focus":null,"format":null},"quality_notes":[]}`;

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** يتحقق من نوع الملف بالبايتات الأولى، لا بالامتداد المعلن فقط. */
export function sniffImageType(buf: Uint8Array): (typeof ALLOWED_IMAGE_TYPES)[number] | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}
