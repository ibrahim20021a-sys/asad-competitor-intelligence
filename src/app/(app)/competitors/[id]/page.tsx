import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, FileText, Pencil } from "lucide-react";
import { AdCard } from "@/components/AdCard";
import { AnalyzeButton, FetchAdsButton } from "@/components/ActionButtons";
import { ManualAdForm } from "@/components/ManualAdForm";
import { BulkPasteForm } from "@/components/BulkPasteForm";
import { ImageAdForm } from "@/components/ImageAdForm";
import { DistributionPie, TrackingChart } from "@/components/Charts";
import { computeTracking } from "@/lib/tracking";
import { hasFeature } from "@/lib/plans";
import { LockedButton, LockedFeature } from "@/components/LockedFeature";
import { Badge, Card, EmptyState, Notice, PageHeader, Stat } from "@/components/ui";
import { canEdit, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { adLibraryPageUrl, tiktokLibraryUrl } from "@/lib/meta/parse";
import { fmtDate, fmtDateTime, fmtNum, platformLabel } from "@/lib/format";
import { KIND_LABELS, type Ad, type AnalysisKind, type Competitor, type FetchRun } from "@/lib/types";

const RUN_TONE = { success: "green", no_data: "gold", failed: "red", skipped: "gray" } as const;
const RUN_LABEL = { success: "نجح", no_data: "لا بيانات", failed: "فشل", skipped: "تخطّي" } as const;

export default async function CompetitorPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ show?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const { show } = await searchParams;
  const supabase = await createClient();

  const { data: comp } = await supabase.from("competitors").select("*").eq("id", id).maybeSingle();
  if (!comp) notFound();
  const c = comp as Competitor;

  const [{ data: adsData }, { data: runsData }, { data: analysesData }] = await Promise.all([
    supabase.from("ads").select("*").eq("competitor_id", id).order("is_active", { ascending: false }).order("start_date", { ascending: false }).limit(500),
    supabase.from("fetch_runs").select("*").eq("competitor_id", id).order("created_at", { ascending: false }).limit(10),
    supabase.from("analyses").select("id,kind,title,status,created_at").contains("competitor_ids", [id]).order("created_at", { ascending: false }).limit(20),
  ]);
  const ads = (adsData ?? []) as Ad[];
  const tracking = computeTracking(ads);
  const { data: clientRow } = c.client_id
    ? await supabase.from("clients").select("id,name").eq("id", c.client_id).maybeSingle()
    : { data: null };
  const runs = (runsData ?? []) as FetchRun[];
  const active = ads.filter((a) => a.is_active);
  const shown = show === "all" ? ads : active.length ? active : ads;
  const editable = canEdit(user.role);
  const lastRun = runs[0];

  const platformCounts: Record<string, number> = {};
  for (const a of active) for (const p of a.platforms) platformCounts[p] = (platformCounts[p] ?? 0) + 1;

  return (
    <>
      <PageHeader
        title={c.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {c.industry ?? "بدون قطاع"} • {c.country}
            {clientRow ? <Link href={`/clients/${clientRow.id}`} className="text-gold-400 hover:underline">منافس لـ {clientRow.name}</Link> : null}
            {c.status === "archived" ? <Badge>مؤرشف</Badge> : null}
            {c.tags.map((t) => <Badge key={t} tone="gold">{t}</Badge>)}
          </span>
        }
        actions={
          <>
            <Link href={`/reports/competitors/${c.id}`} className="btn-ghost"><FileText className="h-4 w-4" /> تقرير PDF</Link>
            {editable ? <Link href={`/competitors/${c.id}/edit`} className="btn-ghost"><Pencil className="h-4 w-4" /> تعديل</Link> : null}
          </>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="الإعلانات النشطة" value={fmtNum(active.length)} />
        <Stat label="إجمالي المحفوظ" value={fmtNum(ads.length)} hint={`${ads.filter((a) => a.source === "manual").length} يدوي`} />
        <Stat label="صفحات Meta" value={fmtNum(c.meta_page_ids.length)} />
        <Stat label="آخر جلب" value={<span className="text-base">{fmtDate(c.last_fetched_at)}</span>} />
      </div>

      <div className="mb-6 grid gap-4 xl:grid-cols-3">
        <Card title="الحسابات والمصادر العامة" className="xl:col-span-1">
          <ul className="space-y-2 text-sm">
            {c.instagram_url ? <li><a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={c.instagram_url} target="_blank" rel="noopener noreferrer">Instagram <ExternalLink className="h-3 w-3" /></a></li> : null}
            {c.facebook_url ? <li><a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={c.facebook_url} target="_blank" rel="noopener noreferrer">Facebook <ExternalLink className="h-3 w-3" /></a></li> : null}
            {c.tiktok_url ? <li><a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={c.tiktok_url} target="_blank" rel="noopener noreferrer">TikTok <ExternalLink className="h-3 w-3" /></a></li> : null}
            <li><a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={tiktokLibraryUrl(c.name)} target="_blank" rel="noopener noreferrer">البحث في مكتبة إعلانات تيك توك <ExternalLink className="h-3 w-3" /></a></li>
            {c.website_url ? <li><a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={c.website_url} target="_blank" rel="noopener noreferrer nofollow">الموقع <ExternalLink className="h-3 w-3" /></a></li> : null}
            {c.meta_page_ids.map((pid) => (
              <li key={pid}>
                <a className="inline-flex items-center gap-1 text-gold-400 hover:underline" href={adLibraryPageUrl(pid, c.country)} target="_blank" rel="noopener noreferrer">
                  عرض في مكتبة الإعلانات <span dir="ltr" className="font-mono text-xs text-ink-400">{pid}</span> <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            ))}
            {!c.instagram_url && !c.facebook_url && !c.meta_page_ids.length ? <li className="text-ink-400">لا توجد روابط.</li> : null}
          </ul>
          {c.notes ? <p className="mt-4 whitespace-pre-line border-t border-ink-800 pt-3 text-sm leading-7 text-ink-300">{c.notes}</p> : null}
        </Card>

        <Card title="الإجراءات" className="xl:col-span-2">
          {editable ? (
            <div className="space-y-4">
              <FetchAdsButton competitorId={c.id} />
              {!c.meta_page_ids.length ? (
                <Notice tone="warn">أضف رقم صفحة Meta من «تعديل» لتفعيل الجلب الآلي.</Notice>
              ) : null}
              <div className="flex flex-wrap gap-2 border-t border-ink-800 pt-4">
                <AnalyzeButton kind="content" competitorIds={[c.id]} disabled={!ads.length} />
                <AnalyzeButton kind="audience" competitorIds={[c.id]} disabled={!ads.length} />
                <AnalyzeButton kind="budget" competitorIds={[c.id]} />
                {hasFeature(user.org!, "ideas") ? (
                  <AnalyzeButton kind="ideas" competitorIds={[c.id]} disabled={!ads.length} label="أفكار إعلانية لمواجهته" />
                ) : (
                  <LockedButton feature="ideas" label="أفكار إعلانية لمواجهته" />
                )}
              </div>
              {!ads.length ? (
                <Notice tone="info" title="الخطوة الأولى: أضف إعلانات">
                  التحليلات تعمل على الإعلانات المحفوظة. افتح «عرض في مكتبة الإعلانات» من بطاقة المصادر، ثم استخدم «إدخال إعلان يدوياً» بالأسفل لكل إعلان تريد تحليله.
                </Notice>
              ) : null}
              <div className="space-y-3 border-t border-ink-800 pt-4">
                <div className="text-xs font-semibold text-ink-300">إضافة إعلانات</div>
                <BulkPasteForm
                  competitorId={c.id}
                  libraryUrl={c.meta_page_ids[0] ? adLibraryPageUrl(c.meta_page_ids[0], c.country) : undefined}
                  tiktokUrl={tiktokLibraryUrl(c.name)}
                />
                <div className="flex flex-wrap items-start gap-2">
                  <ImageAdForm competitorId={c.id} />
                  <ManualAdForm competitorId={c.id} />
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-400">صلاحيتك للعرض فقط.</p>
          )}
        </Card>
      </div>

      {lastRun?.status === "no_data" || lastRun?.status === "failed" || lastRun?.status === "skipped" ? (
        <Notice tone={lastRun.status === "failed" ? "error" : "warn"} title={`آخر عملية جلب: ${RUN_LABEL[lastRun.status]}`} className="mb-6">
          {lastRun.message}
        </Notice>
      ) : null}

      {ads.length && !hasFeature(user.org!, "tracking") ? (
        <div className="mb-6"><LockedFeature feature="tracking" text="شوف متى يطلق منافسك عرضاً جديداً ومتى يوقفه، مع رسم نشاطه لآخر 12 أسبوعاً. متوفرة من باقة" /></div>
      ) : null}
      {ads.length && hasFeature(user.org!, "tracking") ? (
        <Card title="تتبّع التغيّرات (آخر 12 أسبوعاً)" className="mb-6"
          action={<span className="text-xs text-ink-400">آخر 7 أيام: <span className="text-emerald-400">+{tracking.last7.started} بدأت</span> · <span className="text-red-400">{tracking.last7.stopped} توقفت</span></span>}>
          <div className="grid gap-4 xl:grid-cols-3">
            <div className="xl:col-span-2"><TrackingChart data={tracking.weeks} /></div>
            <div>
              <div className="mb-2 text-xs font-semibold text-ink-300">آخر الأحداث</div>
              {tracking.events.length ? (
                <ul className="max-h-64 space-y-2 overflow-y-auto text-xs">
                  {tracking.events.slice(0, 15).map((e, i) => (
                    <li key={i} className="flex gap-2">
                      <span className={e.type === "started" ? "mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" : "mt-1 h-2 w-2 shrink-0 rounded-full bg-red-500"} />
                      <div>
                        <div className="text-ink-400">{fmtDate(e.date)} — {e.type === "started" ? "بدأ" : "توقف"}</div>
                        <a href={`#ad-${e.adId}`} className="text-ink-200 hover:text-gold-400">{e.text || "إعلان بلا نص"}</a>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-ink-400">لا توجد أحداث مؤرخة.</p>}
              {tracking.undatedAds ? <p className="mt-2 text-[11px] text-ink-500">{tracking.undatedAds} إعلان بلا تاريخ بدء لا يظهر في الرسم.</p> : null}
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-ink-500">للتتبّع الدقيق: أعد «اللصق الجماعي» أسبوعياً فتُحدَّث حالات الإعلانات تلقائياً، أو اضغط «توقف» على الإعلان عند انتهائه.</p>
        </Card>
      ) : null}

      {ads.length && Object.keys(platformCounts).length ? (
        <Card title="المنصات (الإعلانات النشطة)" className="mb-6">
          <div className="mx-auto max-w-sm"><DistributionPie data={Object.entries(platformCounts).map(([k, v]) => ({ name: platformLabel(k), value: v }))} /></div>
        </Card>
      ) : null}

      <Card
        title={`الإعلانات (${shown.length})`}
        action={
          <div className="flex gap-2 text-xs">
            <Link href={`/competitors/${c.id}`} className={show !== "all" ? "text-gold-400" : "text-ink-400"}>النشطة</Link>
            <span className="text-ink-600">|</span>
            <Link href={`/competitors/${c.id}?show=all`} className={show === "all" ? "text-gold-400" : "text-ink-400"}>الكل</Link>
          </div>
        }
        className="mb-6"
      >
        {shown.length ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {shown.map((a) => <AdCard key={a.id} ad={a} canEdit={editable} />)}
          </div>
        ) : (
          <EmptyState
            title="لا توجد إعلانات محفوظة"
            description="اجلب الإعلانات من Meta Ad Library API، أو افتح مكتبة الإعلانات العامة وأدخل ما تراه يدوياً. لن نعرض أي بيانات غير حقيقية."
          />
        )}
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="التحليلات السابقة">
          {analysesData?.length ? (
            <ul className="divide-y divide-ink-800 text-sm">
              {analysesData.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2">
                  <Link href={`/analyses/${a.id}`} className="hover:text-gold-400">{KIND_LABELS[a.kind as AnalysisKind]}</Link>
                  <span className="flex items-center gap-2 text-xs text-ink-400">
                    {a.status === "failed" ? <Badge tone="red">فشل</Badge> : null}
                    {fmtDateTime(a.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-400">لا توجد تحليلات.</p>}
        </Card>
        <Card title="سجل عمليات الجلب">
          {runs.length ? (
            <ul className="divide-y divide-ink-800 text-sm">
              {runs.map((r) => (
                <li key={r.id} className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={RUN_TONE[r.status]}>{RUN_LABEL[r.status]} {r.ads_found ? `(${r.ads_found})` : ""}</Badge>
                    <span className="text-xs text-ink-400">{fmtDateTime(r.created_at)}</span>
                  </div>
                  {r.status !== "success" && r.message ? <p className="mt-1 line-clamp-2 text-xs text-ink-400">{r.message}</p> : null}
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-400">لم يُجرَ أي جلب.</p>}
        </Card>
      </div>
    </>
  );
}
