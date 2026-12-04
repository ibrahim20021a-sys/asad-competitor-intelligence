import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    ok: true,
    supabase: isSupabaseConfigured(),
    encryption: Boolean(process.env.APP_ENCRYPTION_KEY),
    time: new Date().toISOString(),
  });
}
