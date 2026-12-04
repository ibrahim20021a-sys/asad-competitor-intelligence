/**
 * عميل Meta Ad Library API الرسمي (Graph API: /ads_archive).
 *
 * حدود يجب معرفتها (حسب توثيق Meta):
 * - الإعلانات التجارية تُرجَع فقط إذا وصلت لأي موقع في الاتحاد الأوروبي/المملكة المتحدة.
 *   الإعلانات التي لم تصل للاتحاد الأوروبي تُرجَع فقط إذا كانت عن قضايا اجتماعية أو انتخابات أو سياسة.
 * - الصرف (spend) ومرات الظهور (impressions) تُعطى كنطاقات وللإعلانات السياسية/القضايا فقط.
 * - search_page_ids يقبل 10 صفحات كحد أقصى في الطلب الواحد.
 * - لا يُرجع الـ API روابط صور مباشرة؛ يُرجع ad_snapshot_url (يحتوي رمز الوصول، لذا لا نخزّنه كما هو).
 */
import { adLibraryAdUrl, stripAccessToken } from "@/lib/meta/parse";

export const AD_FIELDS = [
  "id",
  "ad_creation_time",
  "ad_creative_bodies",
  "ad_creative_link_captions",
  "ad_creative_link_descriptions",
  "ad_creative_link_titles",
  "ad_delivery_start_time",
  "ad_delivery_stop_time",
  "ad_snapshot_url",
  "page_id",
  "page_name",
  "publisher_platforms",
  "languages",
  "currency",
  "spend",
  "impressions",
  "eu_total_reach",
  "target_ages",
  "target_gender",
  "target_locations",
].join(",");

interface Bound {
  lower_bound?: string;
  upper_bound?: string;
}

export interface RawArchivedAd {
  id: string;
  ad_creation_time?: string;
  ad_creative_bodies?: string[];
  ad_creative_link_captions?: string[];
  ad_creative_link_descriptions?: string[];
  ad_creative_link_titles?: string[];
  ad_delivery_start_time?: string;
  ad_delivery_stop_time?: string;
  ad_snapshot_url?: string;
  page_id?: string;
  page_name?: string;
  publisher_platforms?: string[];
  languages?: string[];
  currency?: string;
  spend?: Bound;
  impressions?: Bound;
  eu_total_reach?: number;
  target_ages?: string[];
  target_gender?: string;
  target_locations?: unknown;
}

export interface NormalizedAd {
  source: "meta_ad_library";
  ad_archive_id: string;
  page_id: string | null;
  page_name: string | null;
  body: string | null;
  link_title: string | null;
  link_caption: string | null;
  link_description: string | null;
  library_url: string;
  image_url: null;
  landing_url: null;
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
  raw: Record<string, unknown>;
}

export class MetaApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number,
    public metaCode?: number,
  ) {
    super(message);
  }
}

function num(v: string | number | undefined | null): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function joinUnique(list?: string[]): string | null {
  if (!list || list.length === 0) return null;
  return [...new Set(list.map((s) => s.trim()).filter(Boolean))].join("\n\n— — —\n\n") || null;
}

export function normalizeAd(raw: RawArchivedAd, now = new Date()): NormalizedAd {
  const stop = raw.ad_delivery_stop_time ?? null;
  const isActive = !stop || new Date(stop).getTime() > now.getTime();
  // نحذف رابط snapshot من النسخة الخام المخزّنة لأنه يحتوي رمز الوصول
  const { ad_snapshot_url, ...rest } = raw;
  const safeRaw: Record<string, unknown> = { ...rest };
  if (ad_snapshot_url) safeRaw.ad_snapshot_url = stripAccessToken(ad_snapshot_url);
  return {
    source: "meta_ad_library",
    ad_archive_id: raw.id,
    page_id: raw.page_id ?? null,
    page_name: raw.page_name ?? null,
    body: joinUnique(raw.ad_creative_bodies),
    link_title: joinUnique(raw.ad_creative_link_titles),
    link_caption: joinUnique(raw.ad_creative_link_captions),
    link_description: joinUnique(raw.ad_creative_link_descriptions),
    library_url: adLibraryAdUrl(raw.id),
    image_url: null,
    landing_url: null,
    platforms: raw.publisher_platforms ?? [],
    languages: raw.languages ?? [],
    start_date: raw.ad_delivery_start_time ?? raw.ad_creation_time ?? null,
    stop_date: stop,
    is_active: isActive,
    spend_lower: num(raw.spend?.lower_bound),
    spend_upper: num(raw.spend?.upper_bound),
    impressions_lower: num(raw.impressions?.lower_bound),
    impressions_upper: num(raw.impressions?.upper_bound),
    currency: raw.currency ?? null,
    eu_total_reach: num(raw.eu_total_reach),
    target_ages: raw.target_ages?.length ? raw.target_ages.join(", ") : null,
    target_gender: raw.target_gender ?? null,
    target_locations: raw.target_locations ?? null,
    raw: safeRaw,
  };
}

/** يترجم أخطاء Graph API إلى رسائل عربية مفهومة. */
export function mapMetaError(status: number, body: unknown): MetaApiError {
  const err = (body as { error?: { message?: string; code?: number; error_subcode?: number } })
    ?.error;
  const code = err?.code;
  const original = err?.message ?? "استجابة غير معروفة";
  if (code === 190) {
    return new MetaApiError(
      "رمز الوصول (Access Token) غير صالح أو منتهي الصلاحية. حدّثه من صفحة الإعدادات.",
      "invalid_token",
      status,
      code,
    );
  }
  if (code === 10 || code === 200 || code === 2332 || (code && code >= 200 && code < 300)) {
    return new MetaApiError(
      "التطبيق لا يملك صلاحية Ad Library API. تأكد من تأكيد الهوية في Meta وقبول شروط مكتبة الإعلانات. (" +
        original +
        ")",
      "permission_denied",
      status,
      code,
    );
  }
  if (code === 4 || code === 17 || code === 32 || code === 613 || status === 429) {
    return new MetaApiError(
      "تم تجاوز حد الطلبات لدى Meta. حاول مجدداً بعد بضع دقائق.",
      "rate_limited",
      status,
      code,
    );
  }
  if (code === 100) {
    return new MetaApiError("معامل غير صالح في الطلب: " + original, "invalid_parameter", status, code);
  }
  return new MetaApiError("خطأ من Meta: " + original, "meta_error", status, code);
}

export interface FetchAdsOptions {
  accessToken: string;
  apiVersion: string;
  pageIds: string[];
  countries: string[];
  activeStatus?: "ACTIVE" | "ALL" | "INACTIVE";
  limitPerPage?: number;
  maxPages?: number;
  fetchImpl?: typeof fetch;
  now?: Date;
}

export interface FetchAdsResult {
  ads: NormalizedAd[];
  requests: number;
  truncated: boolean;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

export async function fetchAdsByPageIds(opts: FetchAdsOptions): Promise<FetchAdsResult> {
  const {
    accessToken,
    apiVersion,
    pageIds,
    countries,
    activeStatus = "ALL",
    limitPerPage = 100,
    maxPages = 10,
    fetchImpl = fetch,
    now = new Date(),
  } = opts;
  if (!accessToken) throw new MetaApiError("لم يُضبط Meta Access Token", "missing_token", 400);
  if (pageIds.length === 0) throw new MetaApiError("لا توجد أرقام صفحات", "missing_page_ids", 400);
  if (!/^v\d+\.\d+$/.test(apiVersion)) {
    throw new MetaApiError("صيغة إصدار Graph API غير صحيحة (مثال: v26.0)", "invalid_version", 400);
  }

  const byId = new Map<string, NormalizedAd>();
  let requests = 0;
  let truncated = false;

  for (const group of chunk(pageIds, 10)) {
    const params = new URLSearchParams({
      access_token: accessToken,
      ad_type: "ALL",
      ad_active_status: activeStatus,
      ad_reached_countries: JSON.stringify(countries.length ? countries : ["ALL"]),
      search_page_ids: JSON.stringify(group),
      fields: AD_FIELDS,
      limit: String(limitPerPage),
    });
    let nextUrl: string | null =
      `https://graph.facebook.com/${apiVersion}/ads_archive?${params.toString()}`;
    let pages = 0;

    while (nextUrl) {
      if (pages >= maxPages) {
        truncated = true;
        break;
      }
      const res: Response = await fetchImpl(nextUrl, { cache: "no-store" });
      requests++;
      pages++;
      let body: unknown;
      try {
        body = await res.json();
      } catch {
        throw new MetaApiError("استجابة غير صالحة من Meta", "bad_response", res.status);
      }
      if (!res.ok || (body as { error?: unknown }).error) throw mapMetaError(res.status, body);
      const payload = body as { data?: RawArchivedAd[]; paging?: { next?: string } };
      for (const raw of payload.data ?? []) {
        if (raw?.id) byId.set(raw.id, normalizeAd(raw, now));
      }
      nextUrl = payload.paging?.next ?? null;
    }
  }

  return { ads: [...byId.values()], requests, truncated };
}

/** اختبار اتصال بسيط: طلب صفحة واحدة بحد 1. */
export async function testMetaConnection(
  accessToken: string,
  apiVersion: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; sample: number }> {
  const params = new URLSearchParams({
    access_token: accessToken,
    ad_type: "POLITICAL_AND_ISSUE_ADS",
    ad_reached_countries: JSON.stringify(["US"]),
    search_terms: "news",
    fields: "id",
    limit: "1",
  });
  const res = await fetchImpl(
    `https://graph.facebook.com/${apiVersion}/ads_archive?${params.toString()}`,
    { cache: "no-store" },
  );
  const body = await res.json().catch(() => ({}));
  if (!res.ok || (body as { error?: unknown }).error) throw mapMetaError(res.status, body);
  return { ok: true, sample: ((body as { data?: unknown[] }).data ?? []).length };
}
