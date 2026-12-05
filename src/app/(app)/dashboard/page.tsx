import Link from "next/link";
import type { Metadata } from "next";
import { Card, EmptyState, Notice, PageHeader, Stat, Badge } from "@/components/ui";
import { CompareBars, DistributionPie, TimelineChart } from "@/components/Charts";
import { requireUser, canEdit } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime, fmtNum } from "@/lib/format";
import { KIND_LABELS, type AnalysisKind } from "@/lib/types";
import { OnboardingChecklist } from "@/components/OnboardingChecklist";
import { hasFeature } from "@/lib/plans";

export const metadata: Metadata = { title: "لوحة التحكم" };

const RUN_TONE = { success: "green", no_data: "gold", failed: "red", skipped: "gray" } as const;
const RUN_LABEL = { success: "نجح", no_data: "لا بيانات", failed: "فشل", skipped: "تخطّي" } as const;

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string; welcome?: string }> }) {
  const user = await requireUser();
  const { denied, welcome } = await searchParams;
  const supabase = await createClient();

  const [{ data: competitors }, { data: ads }, { count: analysesCount }, { data: runs }, { data: analyses }, { data: doneKinds }] =
    await Promise.all([
      supabase.from("competitors").select("id,name,status").eq("status", "active"),
      supabase.from("ads").select("competitor_id,is_active,start_date,source").limit(10000),
      supabase.from("analyses").select("id", { count: "exact", head: true }),
      supabase.from("fetch_runs").select("id,competitor_id,status,ads_found,created_at").order("created_at", { ascending: false }).limit(6),
      supabase.from("analyses").select("id,kind,title,status,created_at").order("created_at", { ascending: false }).limit(6),
      supabase.from("analyses").select("kind").eq("status", "completed").limit(500),
    ]);

  const compList = competitors ?? [];
  const adList = ads ?? [];
  const names = new Map(compList.map((c) => [c.id, c.name]));
  const active = adList.filter((a) => a.is_active);

  // إعلانات بدأت حسب الشهر (آخر 6 أشهر)
  const months: { key: string; label: string; count: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({ key: d.toISOString().slice(0, 7), label: d.toISOString().slice(0, 7), count: 0 });
  }
  for (const a of adList) {
    const m = months.find((x) => a.start_date?.startsWith(x.key));
    if (m) m.count++;
  }

  const perComp = compList
    .map((c) => ({
      name: c.name,
      active: active.filter((a) => a.competitor_id === c.id).length,
      total: adList.filter((a) => a.competitor_id === c.id).length,
    }))
    .sort((a, b) => b.active - a.active)
    .slice(0, 8);

  const manual = adList.filter((a) => a.source === "manual").length;
  const sourcePie = [
    { name: "Meta Ad Library API", value: adList.length - manual },
    { name: "إدخال يدوي", value: manual },
  ].filter((x) => x.value > 0);

  return (
    <>
      <PageHeader
        title={`مرحباً ${user.full_name ?? ""}`}
        subtitle="نظرة عامة على نشاط المنافسين الإعلاني من البيانات المتاحة قانونياً"
        actions={canEdit(user.role) ? <Link href="/competitors/new" className="btn-gold">+ إضافة منافس</Link> : null}
      />
      {welcome ? (
        <Notice tone="success" className="mb-4">
          أهلاً بك في اصعد CI 🎉 تجربتك المجانية بدأت — اتبع خطوات «ابدأ من هنا» بالأسفل.
        </Notice>
      ) : null}
      {canEdit(user.role) ? (
        <OnboardingChecklist
          orgId={user.org!.id}
          steps={(() => {
            const first = compList[0];
            const compHref = first ? `/competitors/${first.id}` : "/competitors/new";
            const kinds = new Set((doneKinds ?? []).map((a) => a.kind));
            return [
              { title: "أضف أول منافس", hint: "اسمه ورابط صفحته على فيسبوك أو إنستغرام.", href: "/competitors/new", done: compList.length > 0 },
              { title: "الصق إعلاناته", hint: "من مكتبة إعلانات Meta: انسخ الصفحة والصقها بضغطة.", href: compHref, done: adList.length > 0 },
              { title: "شغّل أول تحليل", hint: "تحليل المحتوى والعروض أو الجمهور المحتمل.", href: compHref, done: [...kinds].some((k) => k !== "ideas") },
              { title: "اطلع بأفكار إعلانية", hint: "6 أفكار جاهزة بلهجتك تواجه منافسك.", href: compHref, done: kinds.has("ideas"), locked: !hasFeature(user.org!, "ideas") },
            ];
          })()}
        />
      ) : null}
      {denied ? <Notice tone="error" className="mb-4">ليست لديك صلاحية للوصول إلى تلك الصفحة.</Notice> : null}

      <div className="stagger mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="المنافسون النشطون" value={fmtNum(compList.length)} />
        <Stat label="الإعلانات المحفوظة" value={fmtNum(adList.length)} hint={`${fmtNum(manual)} منها يدوي`} />
        <Stat label="الإعلانات النشطة" value={fmtNum(active.length)} />
        <Stat label="التحليلات" value={fmtNum(analysesCount ?? 0)} />
      </div>

      {compList.length === 0 ? (
        <EmptyState
          title="لم تُضف منافسين بعد"
          description="ابدأ بإضافة منافس مع رقم صفحته في مكتبة إعلانات Meta، ثم اجلب إعلاناته وحلّلها."
          action={canEdit(user.role) ? <Link href="/competitors/new" className="btn-gold">إضافة أول منافس</Link> : null}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          <Card title="الإعلانات حسب شهر البدء" className="xl:col-span-2">
            <TimelineChart data={months.map(({ label, count }) => ({ label, count }))} />
          </Card>
          <Card title="مصدر البيانات">
            <DistributionPie data={sourcePie} />
          </Card>
          <Card title="الإعلانات النشطة لكل منافس" className="xl:col-span-3">
            <CompareBars data={perComp} keys={[{ key: "active", label: "نشطة" }, { key: "total", label: "الإجمالي", color: "#3a3a43" }]} />
          </Card>
          <Card title="آخر عمليات الجلب" className="xl:col-span-2">
            {runs?.length ? (
              <ul className="divide-y divide-ink-800 text-sm">
                {runs.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                    <Link href={`/competitors/${r.competitor_id}`} className="hover:text-gold-400">{names.get(r.competitor_id) ?? "منافس"}</Link>
                    <div className="flex items-center gap-2">
                      <Badge tone={RUN_TONE[r.status as keyof typeof RUN_TONE]}>{RUN_LABEL[r.status as keyof typeof RUN_LABEL]} {r.ads_found ? `(${r.ads_found})` : ""}</Badge>
                      <span className="text-xs text-ink-400">{fmtDateTime(r.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-400">لا توجد عمليات جلب بعد.</p>}
          </Card>
          <Card title="آخر التحليلات" action={<Link href="/analyses" className="text-xs text-gold-400">الكل</Link>}>
            {analyses?.length ? (
              <ul className="divide-y divide-ink-800 text-sm">
                {analyses.map((a) => (
                  <li key={a.id} className="py-2">
                    <Link href={`/analyses/${a.id}`} className="line-clamp-1 hover:text-gold-400">{a.title}</Link>
                    <div className="mt-0.5 flex gap-2 text-xs text-ink-400">
                      <span>{KIND_LABELS[a.kind as AnalysisKind]}</span>
                      {a.status === "failed" ? <span className="text-red-400">فشل</span> : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-400">لا توجد تحليلات بعد.</p>}
          </Card>
        </div>
      )}
    </>
  );
}
