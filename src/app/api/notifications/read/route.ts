import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";

/** تعليم كل الإشعارات كمقروءة للمستخدم الحالي. */
export const POST = withAuth(
  ["admin", "analyst", "viewer"],
  async ({ user }) => {
    await createAdminClient().from("profiles").update({ notifications_read_at: new Date().toISOString() }).eq("id", user.id);
    return NextResponse.json({ ok: true });
  },
  { allowExpired: true },
);
