import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, readJson, withPlatformAdmin } from "@/lib/api";
import { listPublicSettings, saveSetting } from "@/lib/settings";
import { getSettingDef } from "@/lib/settings-schema";
import { parseAssumptions } from "@/lib/budget/estimate";
import { audit } from "@/lib/audit";

export const GET = withPlatformAdmin(async () => {
  return NextResponse.json({ settings: await listPublicSettings() });
});

const bodySchema = z.object({
  values: z.record(z.string(), z.string().max(8000).nullable()),
});

export const PUT = withPlatformAdmin(async ({ user }, req: Request) => {
  const { values } = bodySchema.parse(await readJson(req));
  const changed: string[] = [];
  for (const [key, raw] of Object.entries(values)) {
    const def = getSettingDef(key);
    if (!def) throw new ApiError(422, "إعداد غير معروف: " + key);
    const value = raw?.trim() ?? null;
    if (value && def.options && !def.options.includes(value)) {
      throw new ApiError(422, `قيمة غير مسموحة لـ ${def.label}`);
    }
    if (value && key === "meta_api_version" && !/^v\d+\.\d+$/.test(value)) {
      throw new ApiError(422, "صيغة الإصدار مثل v26.0");
    }
    if (value && key === "budget_assumptions") {
      try {
        parseAssumptions(value);
      } catch (e) {
        throw new ApiError(422, "افتراضات الميزانية: " + (e as Error).message);
      }
    }
    await saveSetting(key, value, user.id);
    changed.push(key);
  }
  // لا نسجّل القيم نفسها في سجل التدقيق
  await audit(user.id, "settings.update", "settings", undefined, { keys: changed });
  return NextResponse.json({ settings: await listPublicSettings() });
});
