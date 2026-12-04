import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { completeJson, PROVIDER_LABELS, resolveAiConfig } from "@/lib/ai/provider";
import {
  audiencePrompt,
  comparisonPrompt,
  contentPrompt,
  ideasPrompt,
  type ComparisonExtra,
  type PromptCompetitor,
} from "@/lib/ai/prompts";
import {
  audienceResultSchema,
  comparisonResultSchema,
  contentResultSchema,
  ideasResultSchema,
} from "@/lib/ai/schemas";
import { estimateBudget, parseAssumptions, type BudgetEstimate } from "@/lib/budget/estimate";
import { getSettings } from "@/lib/settings";
import { ApiError } from "@/lib/api";
import type { Ad, Analysis, AnalysisKind, Client, Competitor, Profile } from "@/lib/types";
import { KIND_LABELS } from "@/lib/types";

export function adRef(ad: Pick<Ad, "id">): string {
  return ad.id.slice(0, 8);
}

function toPromptCompetitor(c: Competitor, ads: Ad[]): PromptCompetitor {
  return {
    name: c.name,
    industry: c.industry,
    country: c.country,
    ads: ads.map((a) => ({
      id: adRef(a),
      source: a.source,
      page: a.page_name,
      text: a.body,
      title: a.link_title,
      caption: a.link_caption,
      description: a.link_description,
      platforms: a.platforms,
      languages: a.languages,
      start: a.start_date ? a.start_date.slice(0, 10) : null,
      active: a.is_active,
      reported_targeting:
        a.target_ages || a.target_gender || a.target_locations
          ? JSON.stringify({
              ages: a.target_ages,
              gender: a.target_gender,
              locations: a.target_locations,
            })
          : null,
      visual: a.creative
        ? [a.creative.visual.description, a.creative.visual.style, a.creative.offer && `العرض في الصورة: ${a.creative.offer}`, a.creative.cta && `الدعوة: ${a.creative.cta}`]
            .filter(Boolean)
            .join(" | ")
            .slice(0, 500)
        : null,
    })),
  };
}

export function budgetFor(ads: Ad[], competitor: Competitor, assumptionsRaw: string | null): BudgetEstimate {
  const assumptions = parseAssumptions(assumptionsRaw);
  const latestAd = ads.reduce<string | null>(
    (m, a) => (!m || a.fetched_at > m ? a.fetched_at : m),
    null,
  );
  const asOf = competitor.last_fetched_at ?? latestAd;
  return estimateBudget(ads, assumptions, { dataAsOf: asOf ? new Date(asOf) : null });
}

export async function runAnalysis(
  supabase: SupabaseClient,
  user: Profile,
  kind: AnalysisKind,
  competitorIds: string[],
  opts: { clientId?: string | null; brief?: string | null } = {},
): Promise<Analysis> {
  let client: Client | null = null;
  if (opts.clientId) {
    const { data } = await supabase.from("clients").select("*").eq("id", opts.clientId).maybeSingle();
    if (!data) throw new ApiError(404, "العميل غير موجود");
    client = data as Client;
  }
  const { data: comps, error: cErr } = await supabase
    .from("competitors")
    .select("*")
    .in("id", competitorIds);
  if (cErr) throw new Error(cErr.message);
  if (!comps || comps.length !== competitorIds.length) throw new ApiError(404, "منافس غير موجود");
  const competitors = competitorIds.map((id) => (comps as Competitor[]).find((c) => c.id === id)!);

  const { data: adsData, error: aErr } = await supabase
    .from("ads")
    .select("*")
    .in("competitor_id", competitorIds)
    .order("start_date", { ascending: false })
    .limit(2000);
  if (aErr) throw new Error(aErr.message);
  const ads = (adsData ?? []) as Ad[];
  const adsOf = (id: string) => ads.filter((a) => a.competitor_id === id);

  const settings = await getSettings([
    "ai_provider",
    "ai_model",
    "gemini_api_key",
    "anthropic_api_key",
    "openai_api_key",
    "budget_assumptions",
  ]);

  const title =
    kind === "ideas"
      ? `${KIND_LABELS[kind]} — ${client?.name ?? competitors.map((c) => c.name).join(" × ")}`
      : kind === "comparison"
        ? `${KIND_LABELS[kind]}: ${competitors.map((c) => c.name).join(" × ")}`
        : `${KIND_LABELS[kind]} — ${competitors[0].name}`;

  const save = async (row: Partial<Analysis>) => {
    const { data, error } = await supabase
      .from("analyses")
      .insert({ kind, title, competitor_ids: competitorIds, created_by: user.id, client_id: client?.id ?? null, ...row })
      .select("*")
      .single();
    if (error) throw new Error("تعذّر حفظ التحليل: " + error.message);
    return data as Analysis;
  };

  const adRefs: Record<string, { id: string; library_url: string | null; competitor_id: string }> = {};
  for (const a of ads) adRefs[adRef(a)] = { id: a.id, library_url: a.library_url, competitor_id: a.competitor_id };
  const inputSummary = {
    ads_count: Object.fromEntries(competitors.map((c) => [c.name, adsOf(c.id).length])),
    ad_refs: adRefs,
  };

  if (kind === "budget") {
    const c = competitors[0];
    let estimate: BudgetEstimate;
    try {
      estimate = budgetFor(adsOf(c.id), c, settings.budget_assumptions);
    } catch (e) {
      throw new ApiError(422, "افتراضات الميزانية غير صالحة: " + (e as Error).message);
    }
    return save({ result: estimate, input_summary: inputSummary, provider: "heuristic", model: "budget-estimator-v1" });
  }

  for (const c of competitors) {
    if (adsOf(c.id).length === 0) {
      throw new ApiError(
        422,
        `لا توجد إعلانات محفوظة للمنافس «${c.name}». اجلب الإعلانات أو أدخلها يدوياً قبل التحليل.`,
      );
    }
  }

  const resolved = resolveAiConfig(settings);
  const provider = resolved.provider;
  if (!resolved.apiKey) {
    throw new ApiError(
      422,
      `لم يُضبط مفتاح ${PROVIDER_LABELS[provider]}. يمكن للمدير إضافته من صفحة الإعدادات.`,
    );
  }
  const cfg = { provider, apiKey: resolved.apiKey, model: resolved.model };

  try {
    if (kind === "content" || kind === "audience") {
      const pc = toPromptCompetitor(competitors[0], adsOf(competitors[0].id));
      const { system, user: u } = kind === "content" ? contentPrompt(pc) : audiencePrompt(pc);
      const { data, model } = await completeJson(cfg, system, u);
      const schema = kind === "content" ? contentResultSchema : audienceResultSchema;
      const parsed = schema.safeParse(data);
      if (!parsed.success) throw new Error("استجابة النموذج لا تطابق البنية المطلوبة");
      return save({ result: parsed.data, input_summary: inputSummary, provider, model });
    }

    if (kind === "ideas") {
      const { data: prev } = await supabase
        .from("analyses")
        .select("kind,result,competitor_ids,created_at")
        .eq("status", "completed")
        .in("kind", ["content", "comparison"])
        .overlaps("competitor_ids", competitorIds)
        .order("created_at", { ascending: false })
        .limit(6);
      const insights: string[] = [];
      for (const a of prev ?? []) {
        const r = a.result as { summary?: string; ai?: { summary?: string } } | null;
        const text = r?.summary ?? r?.ai?.summary;
        if (text) insights.push(`- ${text.slice(0, 600)}`);
      }
      const ideasClient = client
        ? { name: client.name, industry: client.industry, brief: [client.brief, opts.brief].filter(Boolean).join("\n") || null }
        : opts.brief
          ? { name: "عميل اصعد", industry: competitors[0].industry, brief: opts.brief }
          : null;
      const pcs = competitors.map((c) => toPromptCompetitor(c, adsOf(c.id)));
      const { system, user: u } = ideasPrompt(ideasClient, pcs, insights);
      const { data, model } = await completeJson(cfg, system, u, 16000);
      const parsed = ideasResultSchema.safeParse(data);
      if (!parsed.success) throw new Error("استجابة النموذج لا تطابق البنية المطلوبة");
      return save({
        result: { ...parsed.data, brief: opts.brief ?? null },
        input_summary: { ...inputSummary, insights_used: insights.length },
        provider,
        model,
      });
    }

    // comparison
    const extras: ComparisonExtra[] = [];
    const metrics = competitors.map((c) => {
      let estimate: BudgetEstimate | null = null;
      try {
        estimate = budgetFor(adsOf(c.id), c, settings.budget_assumptions);
      } catch {
        estimate = null;
      }
      const list = adsOf(c.id);
      extras.push({
        name: c.name,
        activeAds: list.filter((a) => a.is_active).length,
        totalAds: list.length,
        budgetMidMonthly: estimate?.monthly.mid ?? null,
        budgetConfidence: estimate?.confidence.level ?? null,
        currency: estimate?.currency ?? null,
      });
      return { competitor_id: c.id, name: c.name, budget: estimate };
    });
    const pcs = competitors.map((c) => toPromptCompetitor(c, adsOf(c.id)));
    const { system, user: u } = comparisonPrompt(pcs, extras);
    const { data, model } = await completeJson(cfg, system, u, 6000);
    const parsed = comparisonResultSchema.safeParse(data);
    if (!parsed.success) throw new Error("استجابة النموذج لا تطابق البنية المطلوبة");
    return save({ result: { ai: parsed.data, metrics }, input_summary: inputSummary, provider, model });
  } catch (e) {
    if (e instanceof ApiError) throw e;
    const failed = await save({
      status: "failed",
      error: (e as Error).message,
      input_summary: inputSummary,
      provider,
      model: cfg.model ?? null,
    });
    throw new ApiError(502, `فشل التحليل: ${(e as Error).message}`, failed.id);
  }
}
