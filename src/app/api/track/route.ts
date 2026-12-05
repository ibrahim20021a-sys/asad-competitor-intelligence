import { NextResponse } from "next/server";
import { clientIp, logEvent, makeLimiter, SITE_EVENTS, type SiteEvent } from "@/lib/events";

const limited = makeLimiter(30, 60 * 60 * 1000);
const ALLOWED: SiteEvent[] = ["landing_view", "signup_view", "free_tool_cta"];

/** عدّاد زيارات بسيط بدون بيانات شخصية. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { event?: string } | null;
  const ev = body?.event as SiteEvent | undefined;
  if (!ev || !SITE_EVENTS.includes(ev) || !ALLOWED.includes(ev)) return NextResponse.json({ ok: false }, { status: 400 });
  if (/bot|crawl|spider|preview/i.test(req.headers.get("user-agent") ?? "")) return NextResponse.json({ ok: true });
  if (!limited(clientIp(req))) await logEvent(ev);
  return NextResponse.json({ ok: true });
}
