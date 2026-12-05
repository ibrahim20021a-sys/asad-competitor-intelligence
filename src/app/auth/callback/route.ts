import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * يستقبل الرجوع من Google ومن رابط «نسيت كلمة المرور» ويحوّل الرمز إلى جلسة.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? "/dashboard";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/dashboard";

  if (url.searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=oauth", url.origin));
  }
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  const back = next === "/reset-password" ? "/forgot-password?error=expired" : "/login?error=oauth";
  return NextResponse.redirect(new URL(back, url.origin));
}
