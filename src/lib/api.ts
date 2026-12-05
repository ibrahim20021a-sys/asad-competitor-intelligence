import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AppRole, CurrentUser } from "@/lib/types";
import { canWrite } from "@/lib/plans";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

type Ctx = { user: CurrentUser; supabase: Awaited<ReturnType<typeof createClient>> };

/**
 * غلاف موحّد لمعالجات API: تحقق الجلسة ومساحة العمل والدور، ومنع الكتابة عند انتهاء الاشتراك،
 * ومعالجة أخطاء بالعربية.
 */
export function withAuth<A extends unknown[]>(
  roles: AppRole[],
  handler: (ctx: Ctx, ...args: A) => Promise<Response>,
  opts: { allowExpired?: boolean } = {},
) {
  return async (...args: A): Promise<Response> => {
    try {
      const user = await getCurrentUser();
      if (!user) throw new ApiError(401, "غير مصرّح: يرجى تسجيل الدخول");
      if (!user.org) throw new ApiError(403, "حسابك غير مرتبط بأي مساحة عمل");
      if (!roles.includes(user.role)) throw new ApiError(403, "ليست لديك صلاحية لهذا الإجراء");
      const req = args[0] instanceof Request ? args[0] : null;
      if (req && req.method !== "GET" && !opts.allowExpired && !canWrite(user.org)) {
        throw new ApiError(
          402,
          user.org.status === "suspended"
            ? "مساحة العمل موقوفة. تواصل مع الدعم."
            : "انتهت التجربة أو الاشتراك. جدّد من صفحة «الاشتراك» لمتابعة الإضافة والتحليل؛ بياناتك محفوظة.",
          "subscription_required",
        );
      }
      const supabase = await createClient();
      return await handler({ user, supabase }, ...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

/** لمسارات مالك المنصة فقط (إدارة الاشتراكات والإعدادات العامة). */
export function withPlatformAdmin<A extends unknown[]>(handler: (ctx: Ctx, ...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      const user = await getCurrentUser();
      if (!user) throw new ApiError(401, "غير مصرّح: يرجى تسجيل الدخول");
      if (!user.is_platform_admin) throw new ApiError(403, "هذا الإجراء لمالك المنصة فقط");
      const supabase = await createClient();
      return await handler({ user, supabase }, ...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown): Response {
  if (e instanceof ApiError) {
    return NextResponse.json({ error: e.message, code: e.code }, { status: e.status });
  }
  if (e instanceof ZodError) {
    const msg = e.issues.map((i) => `${i.path.join(".") || "الحقل"}: ${i.message}`).join(" — ");
    return NextResponse.json({ error: "بيانات غير صالحة: " + msg }, { status: 422 });
  }
  console.error(e);
  const message = e instanceof Error ? e.message : "خطأ غير متوقع";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "جسم الطلب ليس JSON صالحاً");
  }
}
