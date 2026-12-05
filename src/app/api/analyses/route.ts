import { NextResponse } from "next/server";
import { readJson, withAuth } from "@/lib/api";
import { analysisRequestSchema } from "@/lib/validation";
import { runAnalysis } from "@/lib/services/analyze";
import { audit } from "@/lib/audit";
import { assertFeature, assertWithinLimit } from "@/lib/usage";

export const maxDuration = 120;

export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  const { kind, competitorIds, clientId, brief } = analysisRequestSchema.parse(await readJson(req));
  if (kind === "ideas") assertFeature(user.org!, "ideas");
  if (clientId) assertFeature(user.org!, "clients");
  if (kind !== "budget") await assertWithinLimit(user.org!, "ai");
  const analysis = await runAnalysis(supabase, user, kind, competitorIds, { clientId, brief });
  await audit(user.id, "analysis.create", "analysis", analysis.id, { kind });
  return NextResponse.json({ id: analysis.id }, { status: 201 });
});
