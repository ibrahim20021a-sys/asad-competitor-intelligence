import { NextResponse } from "next/server";
import { readJson, withAuth } from "@/lib/api";
import { competitorInputSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";

export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  const input = competitorInputSchema.parse(await readJson(req));
  const { data, error } = await supabase
    .from("competitors")
    .insert({ ...input, created_by: user.id })
    .select("id")
    .single();
  if (error) throw new Error("تعذّر إنشاء المنافس: " + error.message);
  await audit(user.id, "competitor.create", "competitor", data.id, { name: input.name });
  return NextResponse.json({ id: data.id }, { status: 201 });
});
