"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall } from "@/components/client-api";
import type { Competitor } from "@/lib/types";

export function CompetitorForm({
  competitor,
  clients = [],
  defaultClientId,
}: {
  competitor?: Competitor;
  clients?: { id: string; name: string }[];
  defaultClientId?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: f.get("name"),
      industry: f.get("industry"),
      country: f.get("country"),
      instagram_url: f.get("instagram_url"),
      tiktok_url: f.get("tiktok_url"),
      facebook_url: f.get("facebook_url"),
      website_url: f.get("website_url"),
      meta_page_ids: f.get("meta_page_ids"),
      tags: f.get("tags"),
      notes: f.get("notes"),
      status: f.get("status") ?? "active",
      client_id: f.get("client_id") || null,
    };
    setSaving(true);
    setError(null);
    try {
      if (competitor) {
        await apiCall(`/api/competitors/${competitor.id}`, "PATCH", body);
        router.push(`/competitors/${competitor.id}`);
      } else {
        const { id } = await apiCall<{ id: string }>("/api/competitors", "POST", body);
        router.push(`/competitors/${id}`);
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="label">اسم المنافس *</label>
        <input name="name" required maxLength={160} className="input" defaultValue={competitor?.name} />
      </div>
      <div>
        <label className="label">العميل (منافس لمن؟)</label>
        <select name="client_id" className="input" defaultValue={competitor?.client_id ?? defaultClientId ?? ""}>
          <option value="">بدون عميل</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label">القطاع</label>
        <input name="industry" className="input" placeholder="مثال: مطاعم، عقارات، تجميل" defaultValue={competitor?.industry ?? ""} />
      </div>
      <div>
        <label className="label">الدولة (رمز ISO)</label>
        <input name="country" className="input" maxLength={2} dir="ltr" defaultValue={competitor?.country ?? "IQ"} />
      </div>
      <div>
        <label className="label">رابط Instagram</label>
        <input name="instagram_url" dir="ltr" className="input" placeholder="https://instagram.com/brand" defaultValue={competitor?.instagram_url ?? ""} />
      </div>
      <div>
        <label className="label">رابط Facebook</label>
        <input name="facebook_url" dir="ltr" className="input" placeholder="https://facebook.com/brand" defaultValue={competitor?.facebook_url ?? ""} />
      </div>
      <div>
        <label className="label">رابط TikTok</label>
        <input name="tiktok_url" dir="ltr" className="input" placeholder="https://tiktok.com/@brand" defaultValue={competitor?.tiktok_url ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">أرقام صفحات Meta (Page IDs) أو روابط Ad Library</label>
        <textarea name="meta_page_ids" dir="ltr" rows={2} className="input font-mono"
          placeholder="123456789012345, https://www.facebook.com/ads/library/?view_all_page_id=..."
          defaultValue={competitor?.meta_page_ids.join(", ") ?? ""} />
        <p className="mt-1 text-xs leading-6 text-ink-400">
          افتح صفحة المنافس في facebook.com/ads/library واختر الصفحة، ثم انسخ الرابط (يحتوي على view_all_page_id) أو الرقم وحده.
          واجهة Meta لا تقبل اسم المستخدم، بل الرقم فقط.
        </p>
      </div>
      <div>
        <label className="label">الموقع الإلكتروني</label>
        <input name="website_url" dir="ltr" className="input" defaultValue={competitor?.website_url ?? ""} />
      </div>
      <div>
        <label className="label">وسوم (مفصولة بفواصل)</label>
        <input name="tags" className="input" defaultValue={competitor?.tags.join("، ") ?? ""} />
      </div>
      {competitor ? (
        <div>
          <label className="label">الحالة</label>
          <select name="status" className="input" defaultValue={competitor.status}>
            <option value="active">نشط</option>
            <option value="archived">مؤرشف</option>
          </select>
        </div>
      ) : null}
      <div className="md:col-span-2">
        <label className="label">ملاحظات</label>
        <textarea name="notes" rows={3} className="input" defaultValue={competitor?.notes ?? ""} />
      </div>
      {error ? <p role="alert" className="md:col-span-2 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2 md:col-span-2">
        <button className="btn-gold" disabled={saving}>{saving ? "جارٍ الحفظ…" : competitor ? "حفظ التعديلات" : "إضافة المنافس"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>إلغاء</button>
      </div>
    </form>
  );
}
