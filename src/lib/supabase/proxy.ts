import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PUBLIC_PATHS = ["/login", "/signup", "/forgot-password", "/privacy", "/terms", "/manifest.webmanifest", "/en", "/r", "/magic", "/auth/callback", "/api/signup", "/api/track", "/api/free-analysis", "/api/health", "/api/cron", "/setup"];

/** تحديث جلسة Supabase في كل طلب وإعادة توجيه غير المسجلين إلى صفحة الدخول. */
export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;

  if (!url || !key) {
    // بدون إعداد Supabase نعرض صفحة توضيحية بدلاً من الانهيار
    if (path === "/setup" || path.startsWith("/api/health")) return NextResponse.next();
    return NextResponse.redirect(new URL("/setup", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        if (headers) {
          for (const [k, v] of Object.entries(headers)) response.headers.set(k, v);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isAuthed = Boolean(data?.claims?.sub);
  const isPublic = path === "/" || PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"));

  if (!isAuthed && !isPublic) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: "غير مصرّح: يرجى تسجيل الدخول" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", path);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthed && ["/login", "/signup", "/", "/en", "/en/login", "/en/signup"].includes(path)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}
