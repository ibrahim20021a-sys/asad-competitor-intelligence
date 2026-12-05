import { NextResponse } from "next/server";
import { runDaily } from "@/lib/notifications";

export const maxDuration = 300;

/** يستدعيه جدول Vercel يومياً. محمي بـ CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const summary = await runDaily();
    console.log("cron.daily", JSON.stringify(summary));
    return NextResponse.json(summary);
  } catch (e) {
    console.error("cron.daily failed", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
