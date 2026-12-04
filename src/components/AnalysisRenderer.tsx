import { Notice } from "@/components/ui";
import {
  AudienceView,
  BudgetView,
  ComparisonView,
  ContentView,
  IdeasView,
  type AdRefs,
  type ComparisonStored,
} from "@/components/AnalysisViews";
import { audienceResultSchema, comparisonResultSchema, contentResultSchema, ideasResultSchema } from "@/lib/ai/schemas";
import type { BudgetEstimate } from "@/lib/budget/estimate";
import type { Analysis } from "@/lib/types";

const invalid = <Notice tone="error" title="تعذّر عرض النتيجة">بنية النتيجة المخزّنة غير متوقعة.</Notice>;

function isBudget(v: unknown): v is BudgetEstimate {
  const b = v as BudgetEstimate | null;
  return !!b && typeof b === "object" && !!b.daily && !!b.monthly && !!b.confidence && Array.isArray(b.methodology);
}

export function AnalysisRenderer({ analysis }: { analysis: Analysis }) {
  if (analysis.status === "failed") {
    return <Notice tone="error" title="فشل هذا التحليل">{analysis.error}</Notice>;
  }
  const refs = (analysis.input_summary as { ad_refs?: AdRefs } | null)?.ad_refs;

  switch (analysis.kind) {
    case "content": {
      const r = contentResultSchema.safeParse(analysis.result);
      return r.success ? <ContentView result={r.data} refs={refs} /> : invalid;
    }
    case "audience": {
      const r = audienceResultSchema.safeParse(analysis.result);
      return r.success ? <AudienceView result={r.data} /> : invalid;
    }
    case "budget":
      return isBudget(analysis.result) ? <BudgetView estimate={analysis.result} /> : invalid;
    case "comparison": {
      const stored = analysis.result as Partial<ComparisonStored> | null;
      const r = comparisonResultSchema.safeParse(stored?.ai);
      return r.success ? <ComparisonView result={{ ai: r.data, metrics: stored?.metrics ?? [] }} /> : invalid;
    }
    case "ideas": {
      const r = ideasResultSchema.safeParse(analysis.result);
      const brief = (analysis.result as { brief?: string | null } | null)?.brief ?? null;
      return r.success ? <IdeasView result={{ ...r.data, brief }} refs={refs} /> : invalid;
    }
    default:
      return invalid;
  }
}
