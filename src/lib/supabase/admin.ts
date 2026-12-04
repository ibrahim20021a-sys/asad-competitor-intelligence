import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseSecretKey, supabaseUrl } from "@/lib/env";

/**
 * عميل بمفتاح الخدمة — يتجاوز RLS. يُستخدم على الخادم فقط وبعد التحقق من صلاحية المستخدم:
 * الإعدادات المشفّرة، إدارة المستخدمين، سجل التدقيق.
 */
export function createAdminClient() {
  return createClient(supabaseUrl(), supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
