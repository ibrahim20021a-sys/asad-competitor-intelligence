"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall } from "@/components/client-api";

export function PlatformOrgActions({
  orgId,
  plan,
  suspended,
  plans,
}: {
  orgId: string;
  plan: string;
  suspended: boolean;
  plans: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(plan === "trial" ? "starter" : plan);

  async function run(body: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    try {
      await apiCall(`/api/platform/orgs/${orgId}`, "PATCH", body);
      router.refresh();
    } catch (e) {
      window.alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-w-56 flex-col gap-1.5">
      <div className="flex gap-1">
        <select className="input py-1 text-xs" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {plans.filter((p) => p.id !== "trial").map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button className="btn-gold px-2 py-1 text-xs" disabled={busy}
          onClick={() => run({ plan: selected, extendDays: 30 }, "تفعيل/تمديد الاشتراك 30 يوماً بهذه الباقة؟ (بعد استلام الدفع)")}>
          +30 يوم
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        <button className="btn-ghost px-2 py-1 text-xs" disabled={busy} onClick={() => run({ extendTrialDays: 7 })}>تمديد التجربة 7 أيام</button>
        <button className={suspended ? "btn-ghost px-2 py-1 text-xs" : "btn-danger px-2 py-1 text-xs"} disabled={busy}
          onClick={() => run({ status: suspended ? "active" : "suspended" }, suspended ? "إعادة تفعيل المساحة؟" : "إيقاف هذه المساحة؟ لن يستطيعوا الإضافة أو التحليل.")}>
          {suspended ? "إعادة تفعيل" : "إيقاف"}
        </button>
      </div>
    </div>
  );
}
