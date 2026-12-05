import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse, readJson } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { TRIAL_DAYS } from "@/lib/plans";
import { audit } from "@/lib/audit";

const schema = z.object({
  full_name: z.string().trim().min(2, "الاسم قصير").max(120),
  company: z.string().trim().min(2, "اسم الشركة قصير").max(160),
  email: z.email("بريد غير صالح"),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .nullable()
    .transform((v) => (v ? v.replace(/[^\d+]/g, "") : null)),
  password: z.string().min(10, "كلمة المرور 10 أحرف على الأقل").max(72),
  website: z.string().max(0).optional(), // فخ للبوتات: يجب أن يبقى فارغاً
});

// حد بسيط لكل IP داخل نفس النسخة (حماية أولية من الإغراق)
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

/** تسجيل شركة جديدة: حساب + مساحة عمل بتجربة مجانية + عضوية مدير. */
export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (rateLimited(ip)) throw new ApiError(429, "محاولات كثيرة. حاول بعد ساعة.");
    const input = schema.parse(await readJson(req));
    const admin = createAdminClient();
    const email = input.email.toLowerCase();

    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password: input.password,
      email_confirm: true,
      user_metadata: { full_name: input.full_name },
    });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) {
        throw new ApiError(409, "هذا البريد مسجّل مسبقاً. سجّل الدخول، أو اطلب من مدير فريقك إضافتك.");
      }
      throw new Error("تعذّر إنشاء الحساب: " + error.message);
    }
    const userId = created.user.id;

    const { data: org, error: oErr } = await admin
      .from("organizations")
      .insert({
        name: input.company,
        plan: "trial",
        trial_ends_at: new Date(Date.now() + TRIAL_DAYS * 86_400_000).toISOString(),
        contact_phone: input.phone,
        created_by: userId,
      })
      .select("id")
      .single();
    if (oErr || !org) {
      await admin.auth.admin.deleteUser(userId);
      throw new Error("تعذّر إنشاء مساحة العمل");
    }
    await admin.from("organization_members").insert({ org_id: org.id, user_id: userId, role: "admin" });
    await admin.from("profiles").update({ full_name: input.full_name, current_org_id: org.id }).eq("id", userId);
    await audit(userId, "org.signup", "organization", org.id, { company: input.company }, org.id);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
