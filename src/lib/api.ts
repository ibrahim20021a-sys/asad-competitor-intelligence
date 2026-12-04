import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { AppRole, Profile } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

type Ctx = { user: Profile; supabase: Awaited<ReturnType<typeof createClient>> };

/** غلاف موحّد لمعالجات API: تحقق الجلسة والدور، ومعالجة أخطاء بالعربية. */
export function withAuth<A extends unknown[]>(
  roles: AppRole[],
  handler: (ctx: Ctx, ...args: A) => Promise<Response>,
) {
  return async (...args: A): Promise<Response> => {
    try {
      const user = await getCurrentUser();
      if (!user) throw new ApiError(401, "غير مصرّح: يرجى تسجيل الدخول");
      if (!roles.includes(user.role)) throw new ApiError(403, "ليست لديك صلاحية لهذا الإجراء");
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
