import { ExternalLink, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui";
import { DeleteButton, StopAdButton } from "@/components/ActionButtons";
import type { Ad } from "@/lib/types";
import { daysSince, fmtDate, fmtNum, platformLabel } from "@/lib/format";

export function AdCard({ ad, canEdit, competitorName }: { ad: Ad; canEdit: boolean; competitorName?: string }) {
  const running = ad.is_active ? daysSince(ad.start_date) : null;
  const hasSpend = ad.spend_lower !== null || ad.spend_upper !== null;
  return (
    <article id={`ad-${ad.id}`} className="avoid-break flex scroll-mt-24 flex-col rounded-2xl border border-ink-700 bg-ink-850 target:ring-2 target:ring-gold-500">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-ink-800 p-3">
        {ad.is_active ? <Badge tone="green">نشط</Badge> : <Badge tone="gray">متوقف</Badge>}
        {ad.source === "manual" ? (
          <Badge tone="blue" title="أُدخل يدوياً من مصدر عام — ليس من الواجهة البرمجية">
            {ad.entry_method === "bulk_paste" ? "لصق من المكتبة" : ad.entry_method === "image" ? "من صورة" : "إدخال يدوي"}
          </Badge>
        ) : (
          <Badge tone="gold">Meta API</Badge>
        )}
        {ad.platforms.map((p) => (
          <Badge key={p}>{platformLabel(p)}</Badge>
        ))}
        <span className="mr-auto font-mono text-[10px] text-ink-400">#{ad.id.slice(0, 8)}</span>
      </div>
      {ad.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ad.image_url} alt="صورة الإعلان" loading="lazy" referrerPolicy="no-referrer" className="max-h-64 w-full object-cover" />
      ) : (
        <div className="flex items-center gap-2 bg-ink-900 px-3 py-2 text-[11px] text-ink-400">
          <ImageOff className="h-3.5 w-3.5" />
          {ad.source === "meta_ad_library"
            ? "واجهة Meta لا توفر رابط الصورة مباشرة — افتح الإعلان في المكتبة لرؤية التصميم."
            : "لا توجد صورة مُدخلة."}
        </div>
      )}
      <div className="flex-1 space-y-2 p-3 text-sm">
        {competitorName ? <div className="text-xs text-gold-500">{competitorName}</div> : null}
        {ad.page_name ? <div className="text-xs text-ink-400">الصفحة: {ad.page_name}</div> : null}
        {ad.link_title ? <div className="font-semibold text-ink-100">{ad.link_title}</div> : null}
        {ad.body ? (
          <p className="line-clamp-6 whitespace-pre-line leading-7 text-ink-200 print:line-clamp-none">{ad.body}</p>
        ) : (
          <p className="text-ink-400">لا يوجد نص.</p>
        )}
        {ad.link_description ? <p className="text-xs leading-6 text-ink-300">{ad.link_description}</p> : null}
        {ad.link_caption ? <p className="text-xs text-ink-400" dir="ltr">{ad.link_caption}</p> : null}
        {hasSpend ? (
          <div className="rounded-lg border border-gold-700 bg-gold-500/5 p-2 text-xs text-gold-300">
            نطاق صرف منشور من Meta: <span dir="ltr">{fmtNum(ad.spend_lower)} – {fmtNum(ad.spend_upper)} {ad.currency ?? ""}</span>
            {ad.impressions_lower !== null ? <> • ظهور: <span dir="ltr">{fmtNum(ad.impressions_lower)} – {fmtNum(ad.impressions_upper)}</span></> : null}
          </div>
        ) : null}
        {ad.eu_total_reach ? <div className="text-xs text-ink-300">وصول الاتحاد الأوروبي المنشور: {fmtNum(ad.eu_total_reach)}</div> : null}
        {ad.creative ? (
          <details className="rounded-lg border border-ink-700 bg-ink-900 p-2 text-xs leading-6 text-ink-300">
            <summary className="cursor-pointer text-gold-400">التحليل البصري للصورة</summary>
            {ad.creative.visual.description ? <div>الوصف: {ad.creative.visual.description}</div> : null}
            {ad.creative.visual.style ? <div>الأسلوب: {ad.creative.visual.style}</div> : null}
            {ad.creative.visual.dominant_colors.length ? <div>الألوان: {ad.creative.visual.dominant_colors.join("، ")}</div> : null}
            {ad.creative.offer ? <div>العرض: {ad.creative.offer}</div> : null}
            {ad.creative.cta ? <div>الدعوة لإجراء: {ad.creative.cta}</div> : null}
            {ad.creative.quality_notes.length ? <div>ملاحظات: {ad.creative.quality_notes.join(" • ")}</div> : null}
          </details>
        ) : null}
        {ad.manual_note ? <div className="text-xs text-sky-300">ملاحظة المصدر: {ad.manual_note}</div> : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-ink-800 p-3 text-xs text-ink-400">
        <span>البدء: {fmtDate(ad.start_date)}</span>
        <span>الإيقاف: {ad.stop_date ? fmtDate(ad.stop_date) : "—"}</span>
        {running !== null ? <span>يعمل منذ {running} يوماً</span> : null}
        <div className="mr-auto flex items-center gap-2 no-print">
          {ad.library_url ? (
            <a href={ad.library_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-gold-400 hover:underline">
              المكتبة <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
          {ad.landing_url ? (
            <a href={ad.landing_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-gold-400 hover:underline">
              الوجهة <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
          {canEdit ? <StopAdButton adId={ad.id} active={ad.is_active} /> : null}
          {canEdit ? <DeleteButton small url={`/api/ads/${ad.id}`} confirmText="حذف هذا الإعلان من قاعدة البيانات؟" label="" /> : null}
        </div>
      </div>
    </article>
  );
}
