import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAdsByPageIds, MetaApiError } from "@/lib/meta/client";
import { parseCountries } from "@/lib/meta/parse";
import { getSettings } from "@/lib/settings";
import type { Competitor, FetchRun, Profile } from "@/lib/types";

export const NO_DATA_EXPLANATION =
  "لم تُرجع واجهة Meta الرسمية أي إعلانات لهذه الصفحات. السبب الأكثر شيوعاً: Ad Library API لا تُرجع الإعلانات التجارية إلا إذا وصلت إلى الاتحاد الأوروبي/المملكة المتحدة، أو كانت إعلانات سياسية/قضايا. الإعلانات التجارية الموجّهة للعراق فقط تظهر في موقع مكتبة الإعلانات العام ولا تتوفر عبر الواجهة البرمجية. يمكنك فتح المكتبة من زر «عرض في مكتبة الإعلانات» وإدخال ما تراه يدوياً كإعلان مصدره «إدخال يدوي».";

export async function runFetchAds(
  supabase: SupabaseClient,
  user: Profile,
  competitor: Competitor,
): Promise<FetchRun> {
  const record = async (row: Partial<FetchRun>): Promise<FetchRun> => {
    const { data, error } = await supabase
      .from("fetch_runs")
      .insert({ competitor_id: competitor.id, created_by: user.id, ...row })
      .select("*")
      .single();
    if (error) throw new Error("تعذّر حفظ سجل الجلب: " + error.message);
    return data as FetchRun;
  };

  if (competitor.meta_page_ids.length === 0) {
    return record({
      status: "skipped",
      message: "لا توجد أرقام صفحات Meta لهذا المنافس. أضف رقم الصفحة أو رابط Ad Library من صفحة التعديل.",
      error_code: "missing_page_ids",
    });
  }

  const s = await getSettings(["meta_access_token", "meta_api_version", "meta_countries"]);
  const countries = parseCountries(s.meta_countries);
  if (!s.meta_access_token) {
    return record({
      status: "skipped",
      page_ids: competitor.meta_page_ids,
      countries,
      message: "الجلب الآلي من Meta غير مفعّل بعد (يحتاج Meta Access Token في الإعدادات بعد تأكيد هويتك لدى Meta). حتى ذلك الحين: اضغط «عرض في مكتبة الإعلانات»، ثم «إدخال إعلان يدوياً» لكل إعلان، وبعدها شغّل التحليلات — فهي تعمل على الإعلانات اليدوية.",
      error_code: "missing_token",
    });
  }

  try {
    const result = await fetchAdsByPageIds({
      accessToken: s.meta_access_token,
      apiVersion: s.meta_api_version ?? "v26.0",
      pageIds: competitor.meta_page_ids,
      countries,
      activeStatus: "ALL",
    });

    if (result.ads.length === 0) {
      await supabase
        .from("competitors")
        .update({ last_fetched_at: new Date().toISOString() })
        .eq("id", competitor.id);
      return record({
        status: "no_data",
        page_ids: competitor.meta_page_ids,
        countries,
        message: NO_DATA_EXPLANATION,
      });
    }

    const rows = result.ads.map((a) => ({
      ...a,
      competitor_id: competitor.id,
      created_by: user.id,
      fetched_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("ads")
      .upsert(rows, { onConflict: "competitor_id,ad_archive_id" });
    if (error) throw new Error("تعذّر حفظ الإعلانات: " + error.message);

    await supabase
      .from("competitors")
      .update({ last_fetched_at: new Date().toISOString() })
      .eq("id", competitor.id);

    return record({
      status: "success",
      ads_found: result.ads.length,
      ads_upserted: rows.length,
      page_ids: competitor.meta_page_ids,
      countries,
      message: result.truncated
        ? `تم جلب ${rows.length} إعلان (توقف الجلب عند الحد الأقصى للصفحات؛ قد توجد إعلانات أخرى).`
        : `تم جلب ${rows.length} إعلان من Meta Ad Library API.`,
    });
  } catch (e) {
    const err = e instanceof MetaApiError ? e : null;
    return record({
      status: "failed",
      page_ids: competitor.meta_page_ids,
      countries,
      message: (e as Error).message,
      error_code: err?.code ?? "unexpected",
    });
  }
}
