import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret, encryptSecret, maskSecret } from "@/lib/crypto";
import { SETTING_DEFS, getSettingDef } from "@/lib/settings-schema";

type Row = { key: string; value: string | null; is_secret: boolean; updated_at: string };

async function loadRows(): Promise<Map<string, Row>> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("app_settings").select("key,value,is_secret,updated_at");
  if (error) throw new Error("تعذّر قراءة الإعدادات: " + error.message);
  return new Map((data as Row[]).map((r) => [r.key, r]));
}

/** القيمة الفعلية لإعداد: قاعدة البيانات أولاً، ثم متغير البيئة، ثم الافتراضي. */
export async function getSetting(key: string): Promise<string | null> {
  const def = getSettingDef(key);
  if (!def) throw new Error("إعداد غير معروف: " + key);
  const rows = await loadRows();
  const row = rows.get(key);
  if (row?.value) {
    return def.secret ? decryptSecret(row.value) : row.value;
  }
  if (def.env && process.env[def.env]) return process.env[def.env]!;
  return def.defaultValue ?? null;
}

export async function getSettings(keys: string[]): Promise<Record<string, string | null>> {
  const rows = await loadRows();
  const out: Record<string, string | null> = {};
  for (const key of keys) {
    const def = getSettingDef(key);
    if (!def) continue;
    const row = rows.get(key);
    if (row?.value) out[key] = def.secret ? decryptSecret(row.value) : row.value;
    else if (def.env && process.env[def.env]) out[key] = process.env[def.env]!;
    else out[key] = def.defaultValue ?? null;
  }
  return out;
}

export interface PublicSetting {
  key: string;
  label: string;
  help: string;
  secret: boolean;
  options?: string[];
  /** للأسرار: نسخة مقنّعة فقط. لغير الأسرار: القيمة. */
  display: string | null;
  source: "database" | "env" | "default" | "unset";
  updated_at: string | null;
}

/** عرض آمن للإعدادات في الواجهة (لا تُرسل الأسرار أبداً). */
export async function listPublicSettings(): Promise<PublicSetting[]> {
  const rows = await loadRows();
  return SETTING_DEFS.map((def) => {
    const row = rows.get(def.key);
    let value: string | null = null;
    let source: PublicSetting["source"] = "unset";
    if (row?.value) {
      source = "database";
      try {
        value = def.secret ? decryptSecret(row.value) : row.value;
      } catch {
        value = null;
      }
    } else if (def.env && process.env[def.env]) {
      source = "env";
      value = process.env[def.env]!;
    } else if (def.defaultValue) {
      source = "default";
      value = def.defaultValue;
    }
    return {
      key: def.key,
      label: def.label,
      help: def.help,
      secret: def.secret,
      options: def.options,
      display: def.secret ? maskSecret(value) : value,
      source,
      updated_at: row?.updated_at ?? null,
    };
  });
}

/** حفظ إعداد. القيمة الفارغة تحذف القيمة المخزّنة (فيعود للبيئة/الافتراضي). */
export async function saveSetting(key: string, value: string | null, actorId: string) {
  const def = getSettingDef(key);
  if (!def) throw new Error("إعداد غير معروف: " + key);
  const admin = createAdminClient();
  if (!value) {
    const { error } = await admin.from("app_settings").delete().eq("key", key);
    if (error) throw new Error(error.message);
    return;
  }
  const stored = def.secret ? encryptSecret(value) : value;
  const { error } = await admin.from("app_settings").upsert({
    key,
    value: stored,
    is_secret: def.secret,
    updated_by: actorId,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}
