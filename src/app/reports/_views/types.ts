import type { SupabaseClient } from "@supabase/supabase-js";

export interface ReportViewProps {
  /** عميل قاعدة البيانات: جلسة المستخدم (داخلي) أو مفتاح الخدمة (رابط مشترك). كل الاستعلامات مقيّدة بـ orgId صراحة. */
  db: SupabaseClient;
  orgId: string;
  id: string;
  preparedBy: string;
  brand: BrandInfo;
  shared: boolean;
}

export interface BrandInfo {
  name: string;
  logoUrl?: string | null;
  color?: string | null;
}
