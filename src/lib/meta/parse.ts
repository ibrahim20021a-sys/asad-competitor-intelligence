/**
 * أدوات تحليل مدخلات Meta: أرقام الصفحات، روابط Ad Library، روابط Instagram/Facebook.
 * ملاحظة: Ad Library API يقبل أرقام الصفحات (Page IDs) فقط، ولا يحوّل اسم المستخدم إلى رقم.
 */

const PAGE_ID_RE = /^\d{5,20}$/;

export interface PageIdParseResult {
  ids: string[];
  invalid: string[];
}

export function extractPageId(token: string): string | null {
  const t = token.trim();
  if (!t) return null;
  if (PAGE_ID_RE.test(t)) return t;
  let url: URL;
  try {
    url = new URL(t.startsWith("http") ? t : "https://" + t);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|web|business)\./, "");
  if (!["facebook.com", "fb.com"].includes(host)) return null;
  const viewAll = url.searchParams.get("view_all_page_id");
  if (viewAll && PAGE_ID_RE.test(viewAll)) return viewAll;
  if (url.pathname.startsWith("/profile.php")) {
    const id = url.searchParams.get("id");
    if (id && PAGE_ID_RE.test(id)) return id;
  }
  // facebook.com/<numeric id>
  const seg = url.pathname.split("/").filter(Boolean);
  if (seg.length === 1 && PAGE_ID_RE.test(seg[0])) return seg[0];
  if (seg[0] === "pages" && seg.length >= 3 && PAGE_ID_RE.test(seg[seg.length - 1])) {
    return seg[seg.length - 1];
  }
  return null;
}

/** يقبل نصاً فيه أرقام أو روابط مفصولة بفواصل/أسطر/مسافات. */
export function parsePageIds(input: string | string[]): PageIdParseResult {
  const tokens = (Array.isArray(input) ? input : input.split(/[\s,،;]+/))
    .map((s) => s.trim())
    .filter(Boolean);
  const ids = new Set<string>();
  const invalid: string[] = [];
  for (const tok of tokens) {
    const id = extractPageId(tok);
    if (id) ids.add(id);
    else invalid.push(tok);
  }
  return { ids: [...ids], invalid };
}

export type SocialPlatform = "instagram" | "facebook" | "tiktok";

/** يتحقق من أن الرابط يعود فعلاً للمنصة ويعيده بصيغة https موحّدة. */
export function normalizeSocialUrl(raw: string, platform: SocialPlatform): string {
  const value = raw.trim();
  let url: URL;
  try {
    url = new URL(value.startsWith("http") ? value : "https://" + value);
  } catch {
    throw new Error("رابط غير صالح");
  }
  const host = url.hostname.replace(/^(www|m|web)\./, "");
  const allowed = platform === "instagram" ? ["instagram.com"] : platform === "tiktok" ? ["tiktok.com"] : ["facebook.com", "fb.com"];
  if (!allowed.includes(host)) {
    throw new Error(`الرابط ليس من ${allowed[0]}`);
  }
  url.protocol = "https:";
  url.hash = "";
  return url.toString();
}

/** رابط عام لصفحة المعلن في مكتبة الإعلانات (يعرض الإعلانات التجارية في كل الدول). */
export function adLibraryPageUrl(pageId: string, country = "ALL"): string {
  const p = new URLSearchParams({
    active_status: "active",
    ad_type: "all",
    country: country || "ALL",
    view_all_page_id: pageId,
    search_type: "page",
    media_type: "all",
  });
  return `https://www.facebook.com/ads/library/?${p.toString()}`;
}

/** رابط عام لإعلان محدد في المكتبة (لا يحتوي على أي رمز وصول). */
export function adLibraryAdUrl(adArchiveId: string): string {
  return `https://www.facebook.com/ads/library/?id=${encodeURIComponent(adArchiveId)}`;
}

/** يزيل أي access_token من رابط قبل تخزينه أو عرضه. */
export function stripAccessToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    url.searchParams.delete("access_token");
    return url.toString();
  } catch {
    return null;
  }
}

export function parseCountries(input: string | null | undefined): string[] {
  const list = (input ?? "ALL")
    .split(/[\s,،]+/)
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);
  if (list.length === 0 || list.includes("ALL")) return ["ALL"];
  return list.filter((c) => /^[A-Z]{2}$/.test(c));
}

/** مكتبة إعلانات تيك توك العامة (تغطي الإعلانات المعروضة في أوروبا/بريطانيا/سويسرا). */
export function tiktokLibraryUrl(name?: string | null): string {
  const p = new URLSearchParams({ region: "all", adv_name: (name ?? "").trim() });
  return `https://library.tiktok.com/ads?${p.toString()}`;
}
