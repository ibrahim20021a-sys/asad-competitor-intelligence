"use client";

import { useState } from "react";
import { apiCall } from "@/components/client-api";
import { Badge } from "@/components/ui";
import type { PublicSetting } from "@/lib/settings";
import { DEFAULT_ASSUMPTIONS } from "@/lib/budget/estimate";

const SOURCE_LABEL: Record<PublicSetting["source"], string> = {
  database: "محفوظ في قاعدة البيانات (مشفّر للأسرار)",
  env: "من متغيرات البيئة",
  default: "القيمة الافتراضية",
  unset: "غير مضبوط",
};

export function SettingsForm({ initial }: { initial: PublicSetting[] }) {
  const [settings, setSettings] = useState(initial);
  const [values, setValues] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  async function save(payload: Record<string, string | null>) {
    setSaving(true);
    setMsg(null);
    try {
      const { settings } = await apiCall<{ settings: PublicSetting[] }>("/api/settings", "PUT", { values: payload });
      setSettings(settings);
      setValues({});
      setMsg({ ok: true, text: "تم الحفظ" });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function test(target: "meta" | "ai") {
    setTesting(target);
    setMsg(null);
    try {
      const r = await apiCall<{ ok: boolean; message: string }>("/api/settings/test", "POST", { target });
      setMsg({ ok: r.ok, text: r.message });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setTesting(null);
    }
  }

  const changed = Object.fromEntries(Object.entries(values).filter(([, v]) => v.trim() !== ""));

  return (
    <div className="space-y-4">
      {settings.map((s) => (
        <div key={s.key} className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-ink-100">{s.label}</div>
              <div className="text-xs leading-6 text-ink-400">{s.help}</div>
            </div>
            <Badge tone={s.source === "unset" ? "red" : s.source === "database" ? "gold" : "gray"}>
              {SOURCE_LABEL[s.source]}
            </Badge>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {s.options ? (
              <select
                className="input"
                value={values[s.key] ?? s.display ?? ""}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              >
                {s.options.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            ) : s.key === "budget_assumptions" ? (
              <textarea
                dir="ltr"
                rows={6}
                className="input font-mono text-xs"
                placeholder={JSON.stringify(DEFAULT_ASSUMPTIONS, null, 2)}
                value={values[s.key] ?? (s.source === "database" ? (s.display ?? "") : "")}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              />
            ) : (
              <input
                dir="ltr"
                type={s.secret ? "password" : "text"}
                autoComplete="off"
                className="input font-mono"
                placeholder={s.secret ? (s.display ?? "أدخل المفتاح") : (s.display ?? "")}
                value={values[s.key] ?? ""}
                onChange={(e) => setValues({ ...values, [s.key]: e.target.value })}
              />
            )}
            {s.source === "database" ? (
              <button className="btn-danger shrink-0" disabled={saving} onClick={() => save({ [s.key]: null })}>
                مسح
              </button>
            ) : null}
          </div>
        </div>
      ))}

      {msg ? (
        <div className={`rounded-lg border p-3 text-sm ${msg.ok ? "border-emerald-900 bg-emerald-950/40 text-emerald-200" : "border-red-900 bg-red-950/40 text-red-200"}`}>
          {msg.text}
        </div>
      ) : null}

      <div className="sticky bottom-4 flex flex-wrap gap-2 rounded-xl border border-ink-700 bg-ink-900/95 p-3 backdrop-blur">
        <button className="btn-gold" disabled={saving || Object.keys(changed).length === 0} onClick={() => save(changed)}>
          {saving ? "جارٍ الحفظ…" : `حفظ التغييرات (${Object.keys(changed).length})`}
        </button>
        <button className="btn-ghost" disabled={!!testing} onClick={() => test("meta")}>
          {testing === "meta" ? "جارٍ الاختبار…" : "اختبار اتصال Meta"}
        </button>
        <button className="btn-ghost" disabled={!!testing} onClick={() => test("ai")}>
          {testing === "ai" ? "جارٍ الاختبار…" : "اختبار الذكاء الاصطناعي"}
        </button>
      </div>
    </div>
  );
}
