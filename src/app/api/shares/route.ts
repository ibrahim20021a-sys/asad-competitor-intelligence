import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { ApiError, readJson, withAuth } from "@/lib/api";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertFeature } from "@/lib/usage";
import { audit } from "@/lib/audit";
import { getEmailConfig } from "@/lib/email";

const schema = z.object({ kind: z.enum(["client", "competitor", "analysis"]), targetId: z.uuid() });
const TABLE = { client: "clients", competitor: "competitors", analysis: "analyses" } as const;

/** إنشاء (أو إرجاع) رابط مشاركة لتقرير. يرجع الرابط الحالي إن وُجد. */
export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  const org = user.org!;
  const { kind, targetId } = schema.parse(await readJson(req));
  if (kind === "client") assertFeature(org, "client_reports");
  // التحقق عبر جلسة المستخدم (RLS) أن التقرير يخص مساحته
  const { data: target } = await supabase.from(TABLE[kind]).select("id").eq("id", targetId).maybeSingle();
  if (!target) throw new ApiError(404, "التقرير غير موجود");

  const admin = createAdminClient();
  const { siteUrl } = await getEmailConfig();
  const { data: existing } = await admin
    .from("report_shares")
    .select("id,token,views,created_at")
    .eq("org_id", org.id)
    .eq("kind", kind)
    .eq("target_id", targetId)
    .is("revoked_at", null)
    .maybeSingle();
  if (existing) return NextResponse.json({ ...existing, url: `${siteUrl}/r/${existing.token}` });

  const token = randomBytes(18).toString("base64url");
  const { data, error } = await admin
    .from("report_shares")
    .insert({ token, org_id: org.id, kind, target_id: targetId, created_by: user.id })
    .select("id,token,views,created_at")
    .single();
  if (error || !data) throw new ApiError(500, "تعذّر إنشاء الرابط");
  await audit(user.id, "share.create", "report_share", data.id, { kind, targetId }, org.id);
  return NextResponse.json({ ...data, url: `${siteUrl}/r/${data.token}` }, { status: 201 });
});
