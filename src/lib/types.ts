export type AppRole = "admin" | "analyst" | "viewer";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  current_org_id?: string | null;
  is_platform_admin?: boolean;
}

export interface Organization {
  id: string;
  name: string;
  plan: string;
  status: "active" | "suspended";
  trial_ends_at: string | null;
  paid_until: string | null;
  contact_phone: string | null;
  created_at: string;
  logo_url?: string | null;
  brand_color?: string | null;
}

/** المستخدم الحالي: role = دوره داخل مساحة العمل الحالية. */
export interface CurrentUser extends Profile {
  org: Organization | null;
  is_platform_admin: boolean;
}

export interface Competitor {
  id: string;
  name: string;
  industry: string | null;
  country: string;
  instagram_url: string | null;
  tiktok_url?: string | null;
  facebook_url: string | null;
  website_url: string | null;
  meta_page_ids: string[];
  tags: string[];
  notes: string | null;
  status: "active" | "archived";
  client_id: string | null;
  last_fetched_at: string | null;
  created_at: string;
  updated_at: string;
}

export type AdSource = "meta_ad_library" | "manual";

export interface Ad {
  id: string;
  competitor_id: string;
  source: AdSource;
  ad_archive_id: string | null;
  page_id: string | null;
  page_name: string | null;
  body: string | null;
  link_title: string | null;
  link_caption: string | null;
  link_description: string | null;
  library_url: string | null;
  image_url: string | null;
  landing_url: string | null;
  platforms: string[];
  languages: string[];
  start_date: string | null;
  stop_date: string | null;
  is_active: boolean;
  spend_lower: number | null;
  spend_upper: number | null;
  impressions_lower: number | null;
  impressions_upper: number | null;
  currency: string | null;
  eu_total_reach: number | null;
  target_ages: string | null;
  target_gender: string | null;
  target_locations: unknown;
  manual_note: string | null;
  creative: import("@/lib/ai/extract").CreativeAnalysis | null;
  entry_method: string | null;
  fetched_at: string;
  created_at: string;
}

export interface FetchRun {
  id: string;
  competitor_id: string;
  status: "success" | "no_data" | "failed" | "skipped";
  ads_found: number;
  ads_upserted: number;
  countries: string[];
  page_ids: string[];
  message: string | null;
  error_code: string | null;
  created_at: string;
}

export type AnalysisKind = "content" | "audience" | "budget" | "comparison" | "ideas";

export interface Analysis {
  id: string;
  kind: AnalysisKind;
  title: string;
  competitor_ids: string[];
  status: "completed" | "failed";
  result: unknown;
  input_summary: unknown;
  provider: string | null;
  model: string | null;
  error: string | null;
  created_by: string | null;
  client_id: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  industry: string | null;
  brief: string | null;
  status: "active" | "archived";
  created_at: string;
  updated_at: string;
}

export const KIND_LABELS: Record<AnalysisKind, string> = {
  content: "تحليل المحتوى والرسائل",
  audience: "الجمهور المحتمل (استنتاج)",
  budget: "تقدير الميزانية",
  comparison: "مقارنة المنافسين",
  ideas: "أفكار إعلانية",
};

export const ROLE_LABELS: Record<AppRole, string> = {
  admin: "مدير",
  analyst: "محلل",
  viewer: "مشاهد",
};

export const SOURCE_LABELS: Record<AdSource, string> = {
  meta_ad_library: "Meta Ad Library API",
  manual: "إدخال يدوي",
};
