import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "@/lib/env";

/** عميل Supabase بجلسة المستخدم الحالي — يخضع لسياسات RLS. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // يُستدعى أحياناً من Server Component حيث لا يمكن كتابة الكوكيز؛ الـ proxy يتكفّل بالتحديث.
        }
      },
    },
  });
}
