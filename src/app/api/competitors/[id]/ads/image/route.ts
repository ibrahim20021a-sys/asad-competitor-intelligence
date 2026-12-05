import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ApiError, withAuth } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { geminiVisionJson } from "@/lib/ai/provider";
import { creativeSchema, IMAGE_SYSTEM, MAX_IMAGE_BYTES, sniffImageType } from "@/lib/ai/extract";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertWithinLimit } from "@/lib/usage";

export const maxDuration = 90;

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

/** يرفع صورة إعلان، ويقرؤها بـ Gemini، ويعيد بيانات مقترحة للمراجعة (لا يحفظ الإعلان). */
export const POST = withAuth(
  ["admin", "analyst"],
  async ({ user, supabase }, req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const { data: comp } = await supabase.from("competitors").select("id").eq("id", id).maybeSingle();
    if (!comp) throw new ApiError(404, "المنافس غير موجود");
    await assertWithinLimit(user.org!, "ai");

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "لم يصل أي ملف");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "اختر صورة الإعلان");
    if (file.size > MAX_IMAGE_BYTES) throw new ApiError(413, "حجم الصورة أكبر من 4 ميغابايت");
    const buf = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImageType(buf);
    if (!mime) throw new ApiError(415, "الصيغة غير مدعومة. استخدم JPG أو PNG أو WEBP");

    const s = await getSettings(["gemini_api_key", "ai_model"]);
    if (!s.gemini_api_key) {
      throw new ApiError(422, "قراءة الصور تحتاج مفتاح Gemini. أضفه من صفحة الإعدادات.");
    }

    const admin = createAdminClient();
    const path = `${user.org!.id}/${id}/${randomUUID()}.${EXT[mime]}`;
    const { error: upErr } = await admin.storage.from("ad-creatives").upload(path, buf, { contentType: mime, upsert: false });
    if (upErr) throw new Error("تعذّر رفع الصورة: " + upErr.message);
    const { data: pub } = admin.storage.from("ad-creatives").getPublicUrl(path);

    let creative = null;
    let warning: string | null = null;
    try {
      const { data } = await geminiVisionJson({
        apiKey: s.gemini_api_key,
        model: s.ai_model,
        system: IMAGE_SYSTEM,
        prompt: "حلّل صورة الإعلان هذه وأعد JSON حسب البنية.",
        image: { mimeType: mime, base64: Buffer.from(buf).toString("base64") },
      });
      creative = creativeSchema.parse(data);
    } catch (e) {
      warning = "رُفعت الصورة لكن تعذّرت قراءتها: " + (e as Error).message + ". يمكنك كتابة النص يدوياً.";
    }

    return NextResponse.json({ image_url: pub.publicUrl, creative, warning });
  },
);
