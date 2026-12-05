"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall } from "@/components/client-api";
import type { AppRole } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";
import { fmtDate } from "@/lib/format";

interface Member {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AppRole;
  created_at: string;
}

export function UsersAdmin({ users, currentUserId }: { users: Member[]; currentUserId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function update(id: string, patch: { role?: AppRole; remove?: boolean }) {
    if (patch.remove && !window.confirm("إزالة هذا العضو من الفريق؟ لن يستطيع الوصول لبيانات مساحتك.")) return;
    setBusy(id);
    setError(null);
    try {
      await apiCall(`/api/admin/users/${id}`, "PATCH", patch);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const r = await apiCall<{ existing: boolean }>("/api/admin/users", "POST", {
        email: f.get("email"),
        full_name: f.get("full_name"),
        password: f.get("password"),
        role: f.get("role"),
      });
      setNotice(r.existing ? "الحساب موجود مسبقاً فأُضيف لفريقك؛ يدخل بكلمة مروره الحالية." : "أُنشئ الحساب. أرسل للعضو البريد وكلمة المرور ليدخل ويغيّرها من «حسابي».");
      form.reset();
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="card grid gap-3 md:grid-cols-5">
        <div className="font-semibold text-gold-400 md:col-span-5">إضافة عضو للفريق</div>
        <input name="full_name" required minLength={2} placeholder="الاسم" className="input" />
        <input name="email" type="email" dir="ltr" required placeholder="email@company.iq" className="input" />
        <input name="password" type="password" dir="ltr" required minLength={10} placeholder="كلمة مرور مؤقتة (10+)" className="input" autoComplete="new-password" />
        <select name="role" className="input" defaultValue="analyst">
          {(["admin", "analyst", "viewer"] as AppRole[]).map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </select>
        <button className="btn-gold" disabled={creating}>{creating ? "جارٍ الإضافة…" : "إضافة"}</button>
      </form>

      {notice ? <div className="rounded-lg border border-emerald-900 bg-emerald-950/40 p-3 text-sm text-emerald-200">{notice}</div> : null}
      {error ? <div className="rounded-lg border border-red-900 bg-red-950/40 p-3 text-sm text-red-200">{error}</div> : null}

      <div className="card overflow-x-auto p-0">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="border-b border-ink-700 text-xs text-ink-400">
            <tr>
              <th className="p-3 text-right">العضو</th>
              <th className="p-3 text-right">الدور</th>
              <th className="p-3 text-right">انضم</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-ink-800 last:border-0">
                <td className="p-3">
                  <div className="font-medium">{u.full_name ?? "—"}</div>
                  <div className="text-xs text-ink-400" dir="ltr">{u.email}</div>
                </td>
                <td className="p-3">
                  <select className="input w-32 py-1" value={u.role} disabled={busy === u.id || u.id === currentUserId}
                    onChange={(e) => update(u.id, { role: e.target.value as AppRole })}>
                    {(["admin", "analyst", "viewer"] as AppRole[]).map((r) => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </td>
                <td className="p-3 text-ink-300">{fmtDate(u.created_at)}</td>
                <td className="p-3 text-left">
                  {u.id !== currentUserId ? (
                    <button className="btn-danger px-3 py-1 text-xs" disabled={busy === u.id} onClick={() => update(u.id, { remove: true })}>إزالة</button>
                  ) : <span className="text-xs text-ink-400">أنت</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
