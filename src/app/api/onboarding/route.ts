import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, errorResponse, readJson } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { findReferrer, REF_COOKIE } from "@/lib/referrals";
import { createTrialOrg, hasCreatedOrg } from "@/lib/orgs";

const schema = z.object({
  company: z.string().trim().min(2, "اسم الشركة قصير").max(160),
  phone: z.string().trim().max(20).optional().nullable().transform((v) => (v ? v.replace(/[^\d+]/g, "") : null)),
});

/** إنشاء مساحة عمل لمستخدم دخل بـ Google لأول مرة (تجربة واحدة لكل حساب). */
export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) throw new ApiError(401, "غير مصرّح: يرجى تسجيل الدخول");
    if (user.org) throw new ApiError(409, "عندك مساحة عمل مسبقاً");
    if (await hasCreatedOrg(user.id)) {
      throw new ApiError(409, "استخدمت التجربة المجانية من قبل بهذا الحساب. تواصل معنا لتفعيل اشتراك.");
    }
    const input = schema.parse(await readJson(req));
    const m = (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${REF_COOKIE}=([^;]+)`));
    const referredBy = await findReferrer(m ? decodeURIComponent(m[1]) : null);
    await createTrialOrg({ userId: user.id, company: input.company, phone: input.phone, source: "onboarding", referredBy });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
