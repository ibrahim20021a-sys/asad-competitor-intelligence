"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall } from "@/components/client-api";
import type { Client } from "@/lib/types";

export function ClientForm({ client }: { client?: Client }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = { name: f.get("name"), industry: f.get("industry"), brief: f.get("brief"), status: f.get("status") ?? "active" };
    setSaving(true);
    setError(null);
    try {
      if (client) {
        await apiCall(`/api/clients/${client.id}`, "PATCH", body);
        router.push(`/clients/${client.id}`);
      } else {
        const { id } = await apiCall<{ id: string }>("/api/clients", "POST", body);
        router.push(`/clients/${id}`);
      }
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-4 md:grid-cols-2">
      <div>
        <label className="label">اسم العميل *</label>
        <input name="name" required maxLength={160} className="input" defaultValue={client?.name} />
      </div>
      <div>
        <label className="label">القطاع</label>
        <input name="industry" className="input" placeholder="مثال: مطاعم" defaultValue={client?.industry ?? ""} />
      </div>
      <div className="md:col-span-2">
        <label className="label">نبذة عن العميل وعروضه الحقيقية</label>
        <textarea name="brief" rows={4} className="input" defaultValue={client?.brief ?? ""}
          placeholder="ما يميّزه، منتجاته، أسعاره أو عروضه الفعلية، جمهوره، فروعه… تُستخدم في توليد الأفكار الإعلانية ولا يُخترع غيرها." />
      </div>
      {client ? (
        <div>
          <label className="label">الحالة</label>
          <select name="status" className="input" defaultValue={client.status}>
            <option value="active">نشط</option>
            <option value="archived">مؤرشف</option>
          </select>
        </div>
      ) : null}
      {error ? <p className="md:col-span-2 rounded-lg bg-red-950/50 p-3 text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2 md:col-span-2">
        <button className="btn-gold" disabled={saving}>{saving ? "جارٍ الحفظ…" : client ? "حفظ التعديلات" : "إضافة العميل"}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>إلغاء</button>
      </div>
    </form>
  );
}
