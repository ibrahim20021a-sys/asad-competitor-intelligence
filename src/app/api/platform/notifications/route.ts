import { NextResponse } from "next/server";
import { z } from "zod";
import { readJson, withPlatformAdmin } from "@/lib/api";
import { runDaily } from "@/lib/notifications";
import { esc, getEmailConfig, layout, sendEmail } from "@/lib/email";

const schema = z.object({
  action: z.enum(["test", "run", "weekly_now"]),
  orgId: z.uuid().optional(),
});

/** أدوات مالك المنصة: إيميل تجريبي، تشغيل المهمة اليومية الآن، أو تقرير أسبوعي فوري لمساحة. */
export const POST = withPlatformAdmin(async ({ user }, req: Request) => {
  const { action, orgId } = schema.parse(await readJson(req));
  if (action === "test") {
    const cfg = await getEmailConfig();
    await sendEmail(cfg, {
      to: [user.email!],
      subject: "رسالة تجريبية من اصعد CI",
      html: layout({ title: "الإيميل يشتغل ✅", bodyHtml: `<p>وصلت هذه الرسالة إلى ${esc(user.email ?? "")}، يعني إعداد Resend صحيح.</p>`, footerUrl: `${cfg.siteUrl}/account` }),
      text: "الإيميل يشتغل.",
    });
    return NextResponse.json({ ok: true, to: user.email });
  }
  const summary = await runDaily({ forceWeekly: action === "weekly_now", onlyOrgId: orgId });
  return NextResponse.json(summary);
});
