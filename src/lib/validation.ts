import { z } from "zod";
import { creativeSchema } from "@/lib/ai/extract";
import { normalizeSocialUrl, parsePageIds } from "@/lib/meta/parse";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `الحد الأقصى ${max} حرف`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const socialUrl = (platform: "instagram" | "facebook" | "tiktok") =>
  z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v, ctx) => {
      if (!v) return null;
      try {
        return normalizeSocialUrl(v, platform);
      } catch (e) {
        ctx.addIssue({ code: "custom", message: (e as Error).message });
        return z.NEVER;
      }
    });

const httpUrl = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v, ctx) => {
    if (!v) return null;
    try {
      const u = new URL(v.startsWith("http") ? v : "https://" + v);
      if (!["http:", "https:"].includes(u.protocol)) throw new Error();
      return u.toString();
    } catch {
      ctx.addIssue({ code: "custom", message: "رابط غير صالح" });
      return z.NEVER;
    }
  });

export const competitorInputSchema = z.object({
  name: z.string().trim().min(1, "الاسم مطلوب").max(160),
  industry: optionalText(120),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/, "رمز دولة من حرفين مثل IQ")
    .default("IQ"),
  instagram_url: socialUrl("instagram"),
  facebook_url: socialUrl("facebook"),
  tiktok_url: socialUrl("tiktok"),
  website_url: httpUrl,
  meta_page_ids: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v, ctx) => {
      if (!v || (Array.isArray(v) && v.length === 0)) return [] as string[];
      const { ids, invalid } = parsePageIds(v);
      if (invalid.length) {
        ctx.addIssue({
          code: "custom",
          message: `قيم غير مفهومة كأرقام صفحات: ${invalid.join("، ")}. استخدم الرقم أو رابط Ad Library الذي يحتوي view_all_page_id`,
        });
        return z.NEVER;
      }
      if (ids.length > 30) {
        ctx.addIssue({ code: "custom", message: "الحد الأقصى 30 صفحة لكل منافس" });
        return z.NEVER;
      }
      return ids;
    }),
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) =>
      (Array.isArray(v) ? v : (v ?? "").split(/[,،]/))
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20),
    ),
  notes: optionalText(4000),
  status: z.enum(["active", "archived"]).default("active"),
  client_id: z
    .string()
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[0-9a-f-]{36}$/i.test(v), "عميل غير صالح"),
});

export const clientInputSchema = z.object({
  name: z.string().trim().min(1, "اسم العميل مطلوب").max(160),
  industry: optionalText(120),
  brief: optionalText(4000),
  status: z.enum(["active", "archived"]).default("active"),
});

export type CompetitorInput = z.infer<typeof competitorInputSchema>;

const isoDate = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "تاريخ غير صالح" });
      return z.NEVER;
    }
    return d.toISOString();
  });

/** إعلان مُدخل يدوياً من مصدر عام (مثلاً شاهده المحلل في موقع مكتبة الإعلانات). */
export const manualAdSchema = z
  .object({
    ad_archive_id: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((v) => v || null)
      .refine((v) => v === null || /^\d{5,25}$/.test(v), "معرّف المكتبة يجب أن يكون أرقاماً"),
    body: z.string().trim().min(3, "نص الإعلان مطلوب (3 أحرف على الأقل)").max(5000),
    link_title: optionalText(300),
    link_description: optionalText(600),
    image_url: httpUrl,
    landing_url: httpUrl,
    library_url: httpUrl,
    platforms: z.array(z.enum(["facebook", "instagram", "messenger", "audience_network", "threads", "whatsapp", "tiktok"])).default([]),
    start_date: isoDate,
    stop_date: isoDate,
    is_active: z.boolean().default(true),
    manual_note: optionalText(1000),
    creative: creativeSchema.nullable().optional(),
    entry_method: z.enum(["manual", "image"]).default("manual"),
  })
  .refine((v) => !v.start_date || !v.stop_date || v.start_date <= v.stop_date, {
    message: "تاريخ الإيقاف يجب أن يكون بعد تاريخ البدء",
    path: ["stop_date"],
  });

export const analysisRequestSchema = z
  .object({
    kind: z.enum(["content", "audience", "budget", "comparison", "ideas"]),
    competitorIds: z.array(z.uuid("معرّف غير صالح")).min(1, "اختر منافساً واحداً على الأقل").max(8),
    clientId: z.uuid("عميل غير صالح").optional().nullable(),
    brief: z.string().trim().max(2000, "الوصف طويل جداً").optional().nullable(),
  })
  .refine((v) => v.kind !== "comparison" || v.competitorIds.length >= 2, {
    message: "المقارنة تتطلب منافسَين على الأقل",
    path: ["competitorIds"],
  })
  .refine((v) => ["comparison", "ideas"].includes(v.kind) || v.competitorIds.length === 1, {
    message: "هذا النوع من التحليل يعمل على منافس واحد",
    path: ["competitorIds"],
  });

export const createUserSchema = z.object({
  email: z.email("بريد غير صالح"),
  full_name: z.string().trim().min(2).max(120),
  password: z.string().min(10, "كلمة المرور 10 أحرف على الأقل").max(72),
  role: z.enum(["admin", "analyst", "viewer"]),
});

export const updateUserSchema = z.object({
  role: z.enum(["admin", "analyst", "viewer"]).optional(),
  is_active: z.boolean().optional(),
  full_name: z.string().trim().min(2).max(120).optional(),
});
