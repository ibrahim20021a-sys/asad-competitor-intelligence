import Link from "next/link";
import { Badge, Card, List, Notice } from "@/components/ui";
import type { AudienceResult, ComparisonResult, ContentResult, IdeasResult } from "@/lib/ai/schemas";
import { CopyButton } from "@/components/CopyButton";
import type { BudgetEstimate } from "@/lib/budget/estimate";
import { fmtMoney, fmtNum, platformLabel } from "@/lib/format";

export type AdRefs = Record<string, { id: string; library_url: string | null; competitor_id: string }>;

function Evidence({ ids, refs }: { ids: string[]; refs?: AdRefs }) {
  if (!ids?.length) return null;
  return (
    <span className="mr-2 inline-flex flex-wrap gap-1">
      {ids.map((id) => {
        const ref = refs?.[id];
        return ref ? (
          <Link
            key={id}
            href={`/competitors/${ref.competitor_id}#ad-${ref.id}`}
            className="rounded bg-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-gold-300 hover:bg-ink-600"
            title="عرض الإعلان الداعم"
          >
            #{id}
          </Link>
        ) : (
          <span key={id} className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-ink-400" title="معرّف غير مطابق لإعلان محفوظ">
            #{id}?
          </span>
        );
      })}
    </span>
  );
}

const CONF: Record<string, { label: string; tone: "green" | "gold" | "gray" }> = {
  high: { label: "ثقة مرتفعة", tone: "green" },
  medium: { label: "ثقة متوسطة", tone: "gold" },
  low: { label: "ثقة منخفضة", tone: "gray" },
};

export function ContentView({ result, refs }: { result: ContentResult; refs?: AdRefs }) {
  return (
    <div className="space-y-4">
      <Card title="الملخص التنفيذي" className="avoid-break">
        <p className="text-sm leading-8 text-ink-200">{result.summary}</p>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="الرسائل التسويقية الرئيسية" className="avoid-break">
          {result.key_messages.length ? (
            <ul className="space-y-2 text-sm leading-7">
              {result.key_messages.map((m, i) => (
                <li key={i} className="border-b border-ink-800 pb-2 last:border-0">
                  {m.message}
                  <Evidence ids={m.evidence_ad_ids} refs={refs} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-400">—</p>
          )}
        </Card>
        <Card title="العروض المرصودة" className="avoid-break">
          {result.offers.length ? (
            <ul className="space-y-2 text-sm leading-7">
              {result.offers.map((o, i) => (
                <li key={i} className="border-b border-ink-800 pb-2 last:border-0">
                  {o.offer}
                  <Evidence ids={o.evidence_ad_ids} refs={refs} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-400">لم تُرصد عروض صريحة في النصوص.</p>
          )}
        </Card>
        <Card title="نبرة الخطاب" className="avoid-break"><List items={result.tone_of_voice} /></Card>
        <Card title="الدعوات لاتخاذ إجراء (CTA)" className="avoid-break"><List items={result.calls_to_action} /></Card>
        <Card title="المحاور الإبداعية" className="avoid-break"><List items={result.creative_themes} /></Card>
        <Card title="اللغة واللهجة" className="avoid-break">
          <p className="text-sm leading-7 text-ink-200">{result.language_and_dialect || "—"}</p>
        </Card>
        <Card title="نقاط القوة" className="avoid-break"><List items={result.strengths} /></Card>
        <Card title="نقاط الضعف" className="avoid-break"><List items={result.weaknesses} /></Card>
      </div>
      <Card title="فرص لاصعد" className="avoid-break"><List items={result.opportunities_for_asad} /></Card>
      <Notice tone="warn" title="حدود البيانات">
        <List items={result.data_limitations} empty="لم يذكر النموذج حدوداً إضافية." />
      </Notice>
    </div>
  );
}

export function AudienceView({ result }: { result: AudienceResult }) {
  return (
    <div className="space-y-4">
      <Notice tone="warn" title="تنبيه: هذا استنتاج وليس بيانات استهداف">
        {result.disclaimer}
      </Notice>
      {result.reported_targeting ? (
        <Notice tone="info" title="بيانات استهداف منشورة رسمياً من Meta (إعلانات الاتحاد الأوروبي)">
          {result.reported_targeting}
        </Notice>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="الفئة العمرية (تقديرية)"><p className="text-sm text-ink-200">{result.age_range_guess}</p></Card>
        <Card title="الميل حسب الجنس (تقديري)"><p className="text-sm text-ink-200">{result.gender_skew_guess}</p></Card>
      </div>
      <Card title="الشرائح المحتملة">
        <div className="grid gap-3 md:grid-cols-2">
          {result.segments.map((s, i) => (
            <div key={i} className="avoid-break rounded-xl border border-ink-700 bg-ink-900 p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="font-semibold text-ink-100">{s.name}</div>
                <Badge tone={CONF[s.confidence].tone}>{CONF[s.confidence].label}</Badge>
              </div>
              <p className="text-sm leading-7 text-ink-300">{s.description}</p>
              {s.signals.length ? (
                <div className="mt-2 text-xs text-ink-400">الإشارات: {s.signals.join(" • ")}</div>
              ) : null}
            </div>
          ))}
          {!result.segments.length ? <p className="text-sm text-ink-400">لم تُستنتج شرائح.</p> : null}
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="إشارات جغرافية"><List items={result.geography_signals} /></Card>
        <Card title="اهتمامات محتملة"><List items={result.interests} /></Card>
        <Card title="احتياجات ومشكلات يخاطبها"><List items={result.pain_points} /></Card>
      </div>
      <Notice tone="warn" title="حدود البيانات">
        <List items={result.data_limitations} empty="—" />
      </Notice>
    </div>
  );
}

function ScenarioCard({ title, s, currency }: { title: string; s: { low: number; mid: number; high: number }; currency: string }) {
  return (
    <div className="card avoid-break">
      <div className="mb-3 text-sm font-semibold text-gold-400">{title}</div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {(
          [
            ["متحفّظ", s.low],
            ["متوسط", s.mid],
            ["مرتفع", s.high],
          ] as const
        ).map(([label, v]) => (
          <div key={label} className="rounded-lg bg-ink-900 p-3">
            <div className="text-[11px] text-ink-400">{label}</div>
            <div className="mt-1 text-lg font-bold text-ink-100" dir="ltr">{fmtMoney(v, currency)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

const METHOD_LABEL: Record<BudgetEstimate["method"], string> = {
  reported: "مبني على نطاقات صرف منشورة من Meta",
  heuristic: "مبني على افتراضات (لا توجد بيانات صرف رسمية)",
  mixed: "مزيج من بيانات Meta المنشورة والافتراضات",
  insufficient: "بيانات غير كافية",
};

export function BudgetView({ estimate }: { estimate: BudgetEstimate }) {
  const e = estimate;
  const confColor = e.confidence.score >= 65 ? "bg-emerald-500" : e.confidence.score >= 35 ? "bg-gold-500" : "bg-red-500";
  return (
    <div className="space-y-4">
      <Notice tone="warn" title="تقدير وليس رقماً حقيقياً">
        {e.disclaimers[0]}
      </Notice>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="gold">{METHOD_LABEL[e.method]}</Badge>
        <Badge tone="gray">العملة: {e.currency}</Badge>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ScenarioCard title="الصرف اليومي التقديري" s={e.daily} currency={e.currency} />
        <ScenarioCard title="الصرف الشهري التقديري (30 يوماً)" s={e.monthly} currency={e.currency} />
      </div>
      <Card title="درجة الثقة" className="avoid-break">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold">{e.confidence.level}</span>
          <span className="text-ink-300" dir="ltr">{e.confidence.score}/100</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-ink-700">
          <div className={`h-full ${confColor}`} style={{ width: `${e.confidence.score}%` }} />
        </div>
        <div className="mt-3"><List items={e.confidence.reasons} /></div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="المنهجية خطوة بخطوة" className="avoid-break">
          <ol className="list-inside list-decimal space-y-2 text-sm leading-7 text-ink-200 marker:text-gold-500">
            {e.methodology.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ol>
        </Card>
        <Card title="المؤشرات المستخدمة" className="avoid-break">
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-ink-400">إجمالي الإعلانات المحفوظة</dt><dd>{fmtNum(e.signals.totalAds)}</dd>
            <dt className="text-ink-400">الإعلانات النشطة</dt><dd>{fmtNum(e.signals.activeAds)}</dd>
            <dt className="text-ink-400">بدأت خلال 30 يوماً</dt><dd>{fmtNum(e.signals.newLast30Days)}</dd>
            <dt className="text-ink-400">مستمرة ≥ {e.assumptions.sustainedDays} يوماً</dt><dd>{fmtNum(e.signals.sustainedAds)}</dd>
            <dt className="text-ink-400">متوسط أيام التشغيل</dt><dd>{fmtNum(e.signals.avgRunningDays)}</dd>
            <dt className="text-ink-400">إعلانات بصرف منشور</dt><dd>{fmtNum(e.signals.reportedSpendAds)}</dd>
            <dt className="text-ink-400">إعلانات يدوية</dt><dd>{fmtNum(e.signals.manualAds)}</dd>
            <dt className="text-ink-400">المنصات</dt>
            <dd>{Object.entries(e.signals.platforms).map(([p, n]) => `${platformLabel(p)} (${n})`).join("، ") || "—"}</dd>
          </dl>
        </Card>
      </div>
      <Card title="الافتراضات (قابلة للتعديل من الإعدادات)" className="avoid-break">
        <div className="grid gap-3 text-sm md:grid-cols-3">
          {(["low", "mid", "high"] as const).map((k) => (
            <div key={k} className="rounded-lg bg-ink-900 p-3">
              <div className="mb-1 text-xs text-gold-400">{{ low: "متحفّظ", mid: "متوسط", high: "مرتفع" }[k]}</div>
              <div className="text-ink-200">{e.assumptions.adsPerAdSet[k]} إعلانات لكل مجموعة إعلانية</div>
              <div className="text-ink-200">{e.assumptions.dailyPerAdSet[k]} {e.assumptions.currency} يومياً للمجموعة</div>
            </div>
          ))}
        </div>
        <div className="mt-2 text-sm text-ink-300">عتبة اعتبار الإعلان مستمراً: {e.assumptions.sustainedDays} يوماً</div>
        <p className="mt-2 text-xs text-ink-400">هذه افتراضات تشغيلية وليست بيانات سوق موثّقة.</p>
      </Card>
      <Notice tone="info" title="ملاحظات منهجية">
        <List items={e.disclaimers.slice(1)} />
      </Notice>
    </div>
  );
}

export interface ComparisonStored {
  ai: ComparisonResult;
  metrics: { competitor_id: string; name: string; budget: BudgetEstimate | null }[];
}

export function ComparisonView({ result }: { result: ComparisonStored }) {
  const { ai, metrics } = result;
  return (
    <div className="space-y-4">
      <Card title="ملخص المقارنة" className="avoid-break">
        <p className="text-sm leading-8 text-ink-200">{ai.summary}</p>
      </Card>
      <Card title="جدول المقارنة">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-xs text-ink-400">
                <th className="p-2 text-right">البُعد</th>
                {metrics.map((m) => (
                  <th key={m.competitor_id} className="p-2 text-right text-gold-400">{m.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ai.rows.map((row, i) => (
                <tr key={i} className="border-b border-ink-800 align-top last:border-0">
                  <td className="p-2 font-medium text-ink-300">{row.dimension}</td>
                  {metrics.map((m) => (
                    <td key={m.competitor_id} className="p-2 leading-7 text-ink-200">
                      {row.values.find((v) => v.competitor.trim() === m.name.trim())?.value ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="مؤشرات النشاط والميزانية التقديرية (حسابية، ليست من الذكاء الاصطناعي)" className="avoid-break">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead>
              <tr className="border-b border-ink-700 text-xs text-ink-400">
                <th className="p-2 text-right">المنافس</th>
                <th className="p-2 text-right">نشطة</th>
                <th className="p-2 text-right">الشهري (متحفّظ – مرتفع)</th>
                <th className="p-2 text-right">الثقة</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((m) => (
                <tr key={m.competitor_id} className="border-b border-ink-800 last:border-0">
                  <td className="p-2">{m.name}</td>
                  <td className="p-2">{fmtNum(m.budget?.signals.activeAds)}</td>
                  <td className="p-2" dir="ltr">
                    {m.budget ? `${fmtMoney(m.budget.monthly.low, m.budget.currency)} – ${fmtMoney(m.budget.monthly.high, m.budget.currency)}` : "—"}
                  </td>
                  <td className="p-2">{m.budget ? `${m.budget.confidence.level} (${m.budget.confidence.score})` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="التموضع" className="avoid-break">
          <ul className="space-y-2 text-sm leading-7">
            {ai.positioning.map((p, i) => (
              <li key={i}><span className="font-semibold text-gold-300">{p.competitor}:</span> {p.position}</li>
            ))}
          </ul>
        </Card>
        <Card title="فجوات وفرص في السوق" className="avoid-break"><List items={ai.gaps_and_opportunities} /></Card>
      </div>
      <Card title="توصيات لاصعد" className="avoid-break"><List items={ai.recommendations_for_asad} /></Card>
      <Notice tone="warn" title="حدود البيانات"><List items={ai.data_limitations} /></Notice>
    </div>
  );
}

export function IdeasView({ result, refs }: { result: IdeasResult & { brief?: string | null }; refs?: AdRefs }) {
  return (
    <div className="space-y-4">
      <Card title="التموضع المقترح" className="avoid-break">
        <p className="text-sm leading-8 text-ink-200">{result.positioning}</p>
        {result.brief ? <p className="mt-2 text-xs text-ink-400">هدف الحملة المُدخل: {result.brief}</p> : null}
      </Card>
      <Notice tone="info">
        النصوص مقترحات جاهزة للتعديل. ما بين [أقواس مربعة] يُستبدل ببيانات العميل الحقيقية قبل النشر؛ لم يُخترع أي عرض للعميل.
      </Notice>
      <div className="grid gap-4 lg:grid-cols-2">
        {result.ideas.map((idea, i) => {
          const copy = [idea.hook, idea.primary_text, idea.headline && `العنوان: ${idea.headline}`, idea.cta && `الزر: ${idea.cta}`]
            .filter(Boolean)
            .join("\n\n");
          return (
            <article key={i} className="avoid-break flex flex-col rounded-2xl border border-ink-700 bg-ink-850 p-5">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gold-500 text-sm font-bold text-black">{i + 1}</span>
                <h3 className="font-bold text-ink-100">{idea.title}</h3>
              </div>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {idea.format ? <Badge tone="gold">{idea.format}</Badge> : null}
                {idea.angle ? <Badge>{idea.angle}</Badge> : null}
              </div>
              <div className="flex-1 space-y-2 rounded-xl border border-gold-700/40 bg-ink-900 p-3 text-sm leading-7">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs text-gold-400">نص الإعلان</span>
                  <CopyButton text={copy} />
                </div>
                {idea.hook ? <p className="font-semibold text-ink-100">{idea.hook}</p> : null}
                {idea.primary_text ? <p className="whitespace-pre-line text-ink-200">{idea.primary_text}</p> : null}
                {idea.headline ? <p className="text-xs text-ink-300">العنوان: <span className="text-ink-100">{idea.headline}</span></p> : null}
                {idea.cta ? <p className="text-xs text-ink-300">الزر: <span className="text-ink-100">{idea.cta}</span></p> : null}
              </div>
              <dl className="mt-3 space-y-1.5 text-xs leading-6">
                {idea.visual_direction ? <div><dt className="inline text-ink-400">التصميم: </dt><dd className="inline text-ink-200">{idea.visual_direction}</dd></div> : null}
                {idea.counters ? (
                  <div>
                    <dt className="inline text-ink-400">تواجه: </dt>
                    <dd className="inline text-ink-200">{idea.counters}<Evidence ids={idea.evidence_ad_ids} refs={refs} /></dd>
                  </div>
                ) : null}
                {idea.why ? <div><dt className="inline text-ink-400">لماذا تنجح: </dt><dd className="inline text-ink-200">{idea.why}</dd></div> : null}
              </dl>
            </article>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="فجوات في السوق" className="avoid-break"><List items={result.market_gaps} /></Card>
        <Card title="تجنّب (مستهلك عند المنافسين)" className="avoid-break"><List items={result.avoid} /></Card>
      </div>
      <Notice tone="warn" title="حدود البيانات"><List items={result.data_limitations} empty="—" /></Notice>
    </div>
  );
}
