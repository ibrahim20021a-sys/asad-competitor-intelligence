"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Sparkles, Trash2, Printer } from "lucide-react";
import { apiCall } from "@/components/client-api";
import type { AnalysisKind, FetchRun } from "@/lib/types";

export function FetchAdsButton({ competitorId, disabled }: { competitorId: string; disabled?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FetchRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const { run } = await apiCall<{ run: FetchRun }>(`/api/competitors/${competitorId}/fetch-ads`);
      setResult(run);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const tone =
    result?.status === "success"
      ? "border-emerald-900 bg-emerald-950/40 text-emerald-200"
      : result?.status === "failed"
        ? "border-red-900 bg-red-950/40 text-red-200"
        : "border-gold-700 bg-gold-500/5 text-gold-300";

  return (
    <div className="space-y-2">
      <button className="btn-gold" onClick={run} disabled={loading || disabled}>
        <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
        {loading ? "جارٍ الجلب من Meta…" : "جلب الإعلانات من Meta Ad Library"}
      </button>
      {result ? <div className={`rounded-lg border p-3 text-sm leading-7 ${tone}`}>{result.message}</div> : null}
      {error ? <div className="rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{error}</div> : null}
    </div>
  );
}

const KIND_BTN: Record<AnalysisKind, string> = {
  content: "تحليل المحتوى والعروض",
  audience: "استنتاج الجمهور المحتمل",
  budget: "تقدير الميزانية",
  comparison: "مقارنة",
  ideas: "توليد أفكار إعلانية",
};

export function AnalyzeButton({
  kind,
  competitorIds,
  disabled,
  label,
}: {
  kind: AnalysisKind;
  competitorIds: string[];
  disabled?: boolean;
  label?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setLoading(true);
    setError(null);
    try {
      const { id } = await apiCall<{ id: string }>("/api/analyses", "POST", { kind, competitorIds });
      router.push(`/analyses/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button className="btn-ghost" onClick={run} disabled={loading || disabled}>
        <Sparkles className={loading ? "h-4 w-4 animate-pulse text-gold-400" : "h-4 w-4 text-gold-400"} />
        {loading ? (kind === "budget" ? "جارٍ الحساب…" : "جارٍ التحليل بالذكاء الاصطناعي…") : (label ?? KIND_BTN[kind])}
      </button>
      {error ? <div className="max-w-md rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm leading-6 text-red-200">{error}</div> : null}
    </div>
  );
}

export function DeleteButton({
  url,
  confirmText,
  redirectTo,
  label = "حذف",
  small,
}: {
  url: string;
  confirmText: string;
  redirectTo?: string;
  label?: string;
  small?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function run() {
    if (!window.confirm(confirmText)) return;
    setLoading(true);
    try {
      await apiCall(url, "DELETE");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <button className={small ? "btn-danger px-2 py-1 text-xs" : "btn-danger"} onClick={run} disabled={loading}>
      <Trash2 className="h-3.5 w-3.5" /> {label}
    </button>
  );
}

export function PrintButton() {
  return (
    <button className="btn-gold" onClick={() => window.print()}>
      <Printer className="h-4 w-4" /> تنزيل PDF / طباعة
    </button>
  );
}

export function StopAdButton({ adId, active }: { adId: string; active: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function run() {
    if (active && !window.confirm("تسجيل هذا الإعلان كمتوقف اليوم؟")) return;
    setLoading(true);
    try {
      await apiCall(`/api/ads/${adId}`, "PATCH", { is_active: !active });
      router.refresh();
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <button className="btn-ghost px-2 py-1 text-xs" onClick={run} disabled={loading} title={active ? "تسجيل توقف الإعلان" : "إعادة تفعيل"}>
      {active ? "توقف" : "عاد"}
    </button>
  );
}
