"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { apiCall } from "@/components/client-api";
import { PLATFORM_LABELS } from "@/lib/format";
import type { CreativeAnalysis } from "@/lib/ai/extract";

const PLATFORMS = ["facebook", "instagram", "messenger", "audience_network", "threads", "whatsapp"];

export interface ManualAdPrefill {
  body?: string;
  link_title?: string | null;
  image_url?: string;
  creative?: CreativeAnalysis | null;
}

export function ManualAdForm({
  competitorId,
  prefill,
  onDone,
  embedded,
}: {
  competitorId: string;
  prefill?: ManualAdPrefill;
  onDone?: () => void;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(!!embedded);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setSaving(true);
    setError(null);
    try {
      await apiCall(`/api/competitors/${competitorId}/ads`, "POST", {
        ad_archive_id: f.get("ad_archive_id"),
        body: f.get("body"),
        link_title: f.get("link_title"),
        link_description: f.get("link_description"),
        image_url: f.get("image_url"),
        landing_url: f.get("landing_url"),
        library_url: f.get("library_url"),
        platforms: f.getAll("platforms"),
        start_date: f.get("start_date"),
        stop_date: f.get("stop_date"),
        is_active: f.get("is_active") === "on",
        manual_note: f.get("manual_note"),
        creative: prefill?.creative ?? null,
        entry_method: prefill?.image_url ? "image" : "manual",
      });
      form.reset();
      setOpen(false);
      onDone?.();
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button className="btn-ghost" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> إدخال إعلان يدوياً
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-xl border border-ink-600 bg-ink-900 p-4 md:grid-cols-2">
      <p className="text-xs leading-6 text-ink-400 md:col-span-2">
        للإعلانات التي شاهدتها في موقع مكتبة الإعلانات العام ولا تُرجعها الواجهة البرمجية. ستُعلَّم بوضوح بأن مصدرها «إدخال يدوي».
        أدخل فقط ما تراه فعلاً.
      </p>
      <div className="md:col-span-2">
        <label className="label">نص الإعلان *</label>
        <textarea name="body" required minLength={3} rows={4} className="input" defaultValue={prefill?.body ?? ""} />
      </div>
      <div>
        <label className="label">معرّف الإعلان في المكتبة (Library ID)</label>
        <input name="ad_archive_id" dir="ltr" className="input" inputMode="numeric" />
      </div>
      <div>
        <label className="label">العنوان</label>
        <input name="link_title" className="input" defaultValue={prefill?.link_title ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">الوصف</label>
        <input name="link_description" className="input" />
      </div>
      <div>
        <label className="label">رابط الصورة (عام)</label>
        <input name="image_url" dir="ltr" className="input" defaultValue={prefill?.image_url ?? ""} readOnly={!!prefill?.image_url} />
      </div>
      <div>
        <label className="label">رابط الوجهة</label>
        <input name="landing_url" dir="ltr" className="input" />
      </div>
      <div className="md:col-span-2">
        <label className="label">رابط الإعلان في المكتبة</label>
        <input name="library_url" dir="ltr" className="input" />
      </div>
      <div>
        <label className="label">تاريخ البدء</label>
        <input name="start_date" type="date" className="input" />
      </div>
      <div>
        <label className="label">تاريخ الإيقاف</label>
        <input name="stop_date" type="date" className="input" />
      </div>
      <div className="md:col-span-2">
        <span className="label">المنصات</span>
        <div className="flex flex-wrap gap-3 text-sm">
          {PLATFORMS.map((p) => (
            <label key={p} className="flex items-center gap-1.5">
              <input type="checkbox" name="platforms" value={p} className="accent-gold-500" /> {PLATFORM_LABELS[p]}
            </label>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_active" defaultChecked className="accent-gold-500" /> الإعلان نشط حالياً
      </label>
      <div className="md:col-span-2">
        <label className="label">ملاحظة المصدر</label>
        <input name="manual_note" className="input" placeholder="مثال: من مكتبة الإعلانات، بحث بتاريخ…" />
      </div>
      {error ? <p className="md:col-span-2 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2 md:col-span-2">
        <button className="btn-gold" disabled={saving}>{saving ? "جارٍ الحفظ…" : "حفظ الإعلان"}</button>
        <button type="button" className="btn-ghost" onClick={() => (onDone ? onDone() : setOpen(false))}>إلغاء</button>
      </div>
    </form>
  );
}
