import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";

const schema = z.object({ email_reports: z.boolean() });

/** تفضيلات المستخدم الشخصية. */
export const PATCH = withAuth(
  ["admin", "analyst", "viewer"],
  async ({ user }, req: Request) => {
    const input = schema.parse(await readJson(req));
    const { error } = await createAdminClient().from("profiles").update(input).eq("id", user.id);
    if (error) throw new Error("تعذّر الحفظ: " + error.message);
    return NextResponse.json({ ok: true });
  },
  { allowExpired: true },
);
