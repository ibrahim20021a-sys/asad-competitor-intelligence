import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { ApiError, withAuth } from "@/lib/api";
import { sniffImageType } from "@/lib/ai/extract";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertFeature } from "@/lib/usage";
import { audit } from "@/lib/audit";

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const MAX_LOGO = 1024 * 1024;

/** هوية الوكالة: رفع شعار (JPG/PNG/WEBP حتى 1MB) ولون أساسي. يظهران على التقارير والروابط المشتركة. */
export const POST = withAuth(["admin"], async ({ user }, req: Request) => {
  const org = user.org!;
  assertFeature(org, "client_reports");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "طلب غير صالح");
  }
  const admin = createAdminClient();
  const patch: Record<string, string | null> = {};

  const color = String(form.get("color") ?? "").trim();
  if (color) {
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new ApiError(422, "لون غير صالح");
    patch.brand_color = color.toLowerCase();
  }
  if (form.get("removeLogo") === "1") patch.logo_url = null;

  const file = form.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_LOGO) throw new ApiError(413, "حجم الشعار أكبر من 1 ميغابايت");
    const buf = new Uint8Array(await file.arrayBuffer());
    const mime = sniffImageType(buf);
    if (!mime) throw new ApiError(415, "الصيغة غير مدعومة. استخدم PNG أو JPG أو WEBP");
    const path = `${org.id}/brand/${randomUUID()}.${EXT[mime]}`;
    const { error } = await admin.storage.from("ad-creatives").upload(path, buf, { contentType: mime, upsert: false });
    if (error) throw new Error("تعذّر رفع الشعار: " + error.message);
    patch.logo_url = admin.storage.from("ad-creatives").getPublicUrl(path).data.publicUrl;
  }
  if (!Object.keys(patch).length) throw new ApiError(422, "ماكو تغيير");

  const { error } = await admin.from("organizations").update(patch).eq("id", org.id);
  if (error) throw new Error(error.message);
  await audit(user.id, "org.branding", "organization", org.id, { color: patch.brand_color, logo: patch.logo_url !== undefined }, org.id);
  return NextResponse.json({ ok: true, ...patch });
});
