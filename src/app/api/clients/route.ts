import { NextResponse } from "next/server";
import { readJson, withAuth } from "@/lib/api";
import { clientInputSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { assertFeature } from "@/lib/usage";

export const POST = withAuth(["admin", "analyst"], async ({ user, supabase }, req: Request) => {
  assertFeature(user.org!, "clients");
  const input = clientInputSchema.parse(await readJson(req));
  const { data, error } = await supabase.from("clients").insert({ ...input, created_by: user.id }).select("id").single();
  if (error) throw new Error("تعذّر إنشاء العميل: " + error.message);
  await audit(user.id, "client.create", "client", data.id, { name: input.name });
  return NextResponse.json({ id: data.id }, { status: 201 });
});
