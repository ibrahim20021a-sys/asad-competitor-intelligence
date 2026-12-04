import { NextResponse } from "next/server";
import { readJson, withAuth } from "@/lib/api";
import { analysisRequestSchema } from "@/lib/validation";
import { runAnalysis } from "@/lib/services/analyze";
import { audit } from "@/lib/audit";

export const maxDuration = 120;

export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  const { kind, competitorIds, clientId, brief } = analysisRequestSchema.parse(await readJson(req));
  const analysis = await runAnalysis(supabase, user, kind, competitorIds, { clientId, brief });
  await audit(user.id, "analysis.create", "analysis", analysis.id, { kind });
  return NextResponse.json({ id: analysis.id }, { status: 201 });
});
