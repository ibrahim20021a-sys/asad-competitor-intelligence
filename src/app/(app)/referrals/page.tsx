import type { Metadata } from "next";
import { Gift, MessageCircle, UserPlus, BadgeCheck, CalendarPlus } from "lucide-react";
import { Card, PageHeader, Stat } from "@/components/ui";
import { CopyButton } from "@/components/CopyButton";
import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureReferralCode, FRIEND_BONUS_DAYS, REFERRER_REWARD_DAYS } from "@/lib/referrals";
import { getEmailConfig } from "@/lib/email";
import { fmtNum } from "@/lib/format";

export const metadata: Metadata = { title: "ادعُ واربح" };

export default async function ReferralsPage() {
  const user = await requireUser(["admin"]);
  const org = user.org!;
  let code: string;
  try {
    code = await ensureReferralCode(org.id);
  } catch {
    return (
      <div className="space-y-6">
        <PageHeader title="ادعُ واربح 🎁" />
        <Card><p className="text-sm text-ink-300">ما كدرنا نجهّز رابط دعوتك هسه. حدّث الصفحة بعد ثواني.</p></Card>
      </div>
    );
  }
  const { siteUrl } = await getEmailConfig();
  const link = `${siteUrl}/?ref=${code}`;
  const { data: invited } = await createAdminClient().from("organizations").select("id,referral_rewarded_at").eq("referred_by", org.id);
  const signed = invited?.length ?? 0;
  const paid = (invited ?? []).filter((o) => o.referral_rewarded_at).length;
  const msg = `جرّب منصة اصعد CI: تحلل إعلانات منافسيك بالذكاء الاصطناعي وتكتبلك إعلانات جاهزة 🔥\nسجّل من رابطي وتاخذ ${FRIEND_BONUS_DAYS} أيام إضافية مجاناً:\n${link}`;

  return (
    <div className="space-y-6">
      <PageHeader title="ادعُ واربح 🎁" subtitle={`كل صديق يشترك من رابطك = ${REFERRER_REWARD_DAYS} يوم مجاناً إلك.`} />

      <div className="rounded-3xl border border-gold-700/60 bg-[radial-gradient(ellipse_at_top_right,rgba(212,175,55,0.14),transparent_60%)] p-6">
        <div className="text-sm text-ink-300">رابط الدعوة مالتك</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code dir="ltr" className="min-w-0 flex-1 truncate rounded-lg bg-ink-900 px-3 py-2 text-sm text-gold-300">{link}</code>
          <CopyButton text={link} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="btn-gold">
            <MessageCircle className="h-4 w-4" /> دز الدعوة على واتساب
          </a>
          <div className="flex items-center gap-2 text-xs text-ink-400">أو انسخ الرسالة كاملة: <CopyButton text={msg} /></div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="سجّلوا من رابطك" value={fmtNum(signed)} />
        <Stat label="اشتركوا (دفعوا)" value={fmtNum(paid)} />
        <Stat label="أيام ربحتها" value={fmtNum(paid * REFERRER_REWARD_DAYS)} />
      </div>

      <Card title="شلون يشتغل؟">
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            [UserPlus, "صديقك يسجّل من رابطك", `وياخذ تجربة مجانية أطول بـ ${FRIEND_BONUS_DAYS} أيام.`],
            [BadgeCheck, "يشترك بأي باقة", "أول ما يتفعّل اشتراكه المدفوع."],
            [CalendarPlus, `تاخذ ${REFERRER_REWARD_DAYS} يوم مجاناً`, "تنضاف تلقائياً على اشتراكك أو تجربتك. بدون حد لعدد الأصدقاء."],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Gift;
            return (
              <li key={i} className="rounded-xl border border-ink-700 p-4">
                <I className="h-5 w-5 text-gold-400" />
                <div className="mt-2 font-semibold">{t as string}</div>
                <p className="mt-1 text-sm leading-6 text-ink-400">{d as string}</p>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-xs text-ink-500">المكافأة مرة وحدة لكل مساحة عمل تشترك. ما تنحسب إذا سجّلت حساب ثاني لنفسك.</p>
      </Card>
    </div>
  );
}
