import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { esc, getEmailConfig, layout, sendEmail, type EmailConfig } from "@/lib/email";
import { canWrite, hasFeature } from "@/lib/plans";
import { baghdadDay, reminderFor, reminderText } from "@/lib/notify-rules";
import { computeTracking, type TrackAd } from "@/lib/tracking";
import type { Organization } from "@/lib/types";
import { notify } from "@/lib/notifications-inapp";

type Admin = ReturnType<typeof createAdminClient>;

export interface RunSummary {
  emailConfigured: boolean;
  reminders: number;
  weekly: number;
  skipped: number;
  failed: number;
  errors: string[];
}

/** يحجز مفتاح الرسالة؛ يرجع false إن أُرسلت مسبقاً (لمنع التكرار عند إعادة التشغيل). */
async function claim(admin: Admin, orgId: string, kind: string, key: string): Promise<number | null> {
  const { data, error } = await admin
    .from("email_log")
    .insert({ org_id: orgId, kind, dedupe_key: key, status: "skipped" })
    .select("id")
    .single();
  if (error) return null; // مفتاح مكرر = أُرسلت سابقاً
  return data.id as number;
}

async function finish(admin: Admin, id: number, status: "sent" | "failed", recipients: number, error?: string) {
  await admin.from("email_log").update({ status, recipients, error: error?.slice(0, 500) ?? null }).eq("id", id);
}

async function recipients(admin: Admin, orgId: string, roles: string[], weeklyOnly: boolean): Promise<string[]> {
  const { data: members } = await admin.from("organization_members").select("user_id,role").eq("org_id", orgId).in("role", roles);
  const ids = (members ?? []).map((m) => m.user_id);
  if (!ids.length) return [];
  let q = admin.from("profiles").select("email,is_active,email_reports").in("id", ids).eq("is_active", true);
  if (weeklyOnly) q = q.eq("email_reports", true);
  const { data } = await q;
  return (data ?? []).map((p) => p.email as string).filter(Boolean);
}

async function weeklyHtml(admin: Admin, cfg: EmailConfig, org: Organization, now: Date) {
  const { data: comps } = await admin.from("competitors").select("id,name").eq("org_id", org.id).eq("status", "active").limit(200);
  if (!comps?.length) return null;
  const { data: ads } = await admin
    .from("ads")
    .select("id,competitor_id,start_date,stop_date,is_active,body,link_title,created_at")
    .eq("org_id", org.id)
    .limit(10000);
  const since = now.getTime() - 7 * 86_400_000;
  const rows = comps.map((c) => {
    const list = (ads ?? []).filter((a) => a.competitor_id === c.id) as (TrackAd & { competitor_id: string })[];
    const t = computeTracking(list, { now, weeks: 1 });
    const saved = list.filter((a) => a.created_at && new Date(a.created_at).getTime() >= since).length;
    const activeNow = list.filter((a) => a.is_active).length;
    const latest = t.events.find((e) => e.type === "started" && new Date(e.date).getTime() >= since);
    return { name: c.name as string, ...t.last7, saved, activeNow, latest: latest?.text ?? null };
  });
  rows.sort((a, b) => b.started + b.saved - (a.started + a.saved));
  const totalStarted = rows.reduce((s, r) => s + r.started, 0);
  const totalStopped = rows.reduce((s, r) => s + r.stopped, 0);
  const totalSaved = rows.reduce((s, r) => s + r.saved, 0);

  const table = rows
    .slice(0, 15)
    .map(
      (r) => `<tr>
  <td style="padding:8px;border-bottom:1px solid #2a2a30"><b>${esc(r.name)}</b>${r.latest ? `<br><span style="color:#9a9aa2;font-size:13px">أحدث إعلان: ${esc(r.latest)}</span>` : ""}</td>
  <td style="padding:8px;border-bottom:1px solid #2a2a30;color:#34d399;text-align:center">+${r.started}</td>
  <td style="padding:8px;border-bottom:1px solid #2a2a30;color:#f87171;text-align:center">${r.stopped}</td>
  <td style="padding:8px;border-bottom:1px solid #2a2a30;text-align:center">${r.activeNow}</td></tr>`,
    )
    .join("");

  const quiet = totalStarted === 0 && totalStopped === 0 && totalSaved === 0;
  const body = `
<p>هذا ملخص نشاط منافسي «${esc(org.name)}» خلال آخر 7 أيام، حسب الإعلانات المحفوظة في حسابك.</p>
<p style="font-size:16px"><b style="color:#34d399">${totalStarted}</b> إعلان بدأ · <b style="color:#f87171">${totalStopped}</b> توقف · <b>${totalSaved}</b> أُضيف للمنصة</p>
${quiet ? `<p style="color:#d4af37">ما أُضيفت إعلانات جديدة هذا الأسبوع. افتح مكتبة إعلانات Meta لكل منافس والصق إعلاناته حتى يبقى التتبّع دقيقاً.</p>` : ""}
<table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px">
<tr style="color:#9a9aa2"><th style="text-align:right;padding:8px">المنافس</th><th style="padding:8px">بدأ</th><th style="padding:8px">توقف</th><th style="padding:8px">نشط الآن</th></tr>
${table}</table>
<p style="margin-top:18px">💡 اقتراح الأسبوع: شغّل «أفكار إعلانية» على أنشط منافس حتى تطلع بأفكار جاهزة تواجه عروضه الجديدة.</p>`;
  const text = `ملخص أسبوعي لـ ${org.name}: ${totalStarted} بدأ، ${totalStopped} توقف، ${totalSaved} أُضيف.\n` +
    rows.slice(0, 15).map((r) => `- ${r.name}: +${r.started} / -${r.stopped} (نشط ${r.activeNow})`).join("\n") +
    `\n\nافتح المنصة: ${cfg.siteUrl}/dashboard`;
  return { html: layout({ title: "تقريرك الأسبوعي عن المنافسين", bodyHtml: body, cta: { label: "افتح لوحة التحكم", url: `${cfg.siteUrl}/dashboard` }, footerUrl: `${cfg.siteUrl}/account` }), text };
}

/** المهمة اليومية: تذكيرات الاشتراك يومياً + التقرير الأسبوعي يوم الأحد (بتوقيت بغداد). */
export async function runDaily(opts: { now?: Date; forceWeekly?: boolean; onlyOrgId?: string } = {}): Promise<RunSummary> {
  const now = opts.now ?? new Date();
  const admin = createAdminClient();
  const cfg = await getEmailConfig();
  const sum: RunSummary = { emailConfigured: !!cfg.apiKey, reminders: 0, weekly: 0, skipped: 0, failed: 0, errors: [] };

  let q = admin.from("organizations").select("id,name,plan,status,trial_ends_at,paid_until,contact_phone,created_at");
  if (opts.onlyOrgId) q = q.eq("id", opts.onlyOrgId);
  const { data: orgs, error } = await q;
  if (error) throw new Error("تعذّر قراءة مساحات العمل: " + error.message);
  const day = baghdadDay(now);

  for (const org of (orgs ?? []) as Organization[]) {
    // 0) إشعارات داخل المنصة (لا تحتاج إيميل)
    const r = reminderFor(org, now);
    if (r) {
      const t = reminderText(r.kind, org);
      await notify(org.id, { kind: r.kind.startsWith("trial") ? "trial" : "billing", title: t.subject, body: t.lines[0], href: "/subscription", dedupeKey: `inapp:${r.key}` });
    }
    if (day.isSunday && canWrite(org, now)) {
      const since = new Date(now.getTime() - 7 * 86_400_000).toISOString();
      const { count } = await admin.from("ads").select("id", { count: "exact", head: true }).eq("org_id", org.id).gte("start_date", since);
      await notify(org.id, {
        kind: "weekly",
        title: count ? `📊 منافسيك بدأوا ${count} إعلان جديد هذا الأسبوع` : "📊 ملخص الأسبوع: ما انضافت إعلانات جديدة",
        body: count ? "افتح «المساعد الذكي» واسأله شنو الجديد عندهم." : "الصق إعلانات منافسيك الجديدة حتى يبقى التتبّع دقيق.",
        href: count ? "/assistant" : "/competitors",
        dedupeKey: `inapp:weekly:${org.id}:${day.date}`,
      });
    }
    if (!cfg.apiKey) continue;

    // 1) تذكير الاشتراك بالإيميل
    if (r) {
      const id = await claim(admin, org.id, r.kind, r.key);
      if (id === null) sum.skipped++;
      else {
        const to = await recipients(admin, org.id, ["admin"], false);
        const t = reminderText(r.kind, org);
        try {
          await sendEmail(cfg, {
            to,
            subject: t.subject,
            html: layout({ title: t.subject, bodyHtml: t.lines.map((l) => `<p>${esc(l)}</p>`).join(""), cta: { label: t.cta, url: `${cfg.siteUrl}/subscription` }, footerUrl: `${cfg.siteUrl}/account` }),
            text: t.lines.join("\n") + `\n\n${cfg.siteUrl}/subscription`,
          });
          await finish(admin, id, "sent", to.length);
          sum.reminders++;
        } catch (e) {
          await finish(admin, id, "failed", 0, (e as Error).message);
          sum.failed++;
          sum.errors.push(`${org.name}: ${(e as Error).message}`);
        }
      }
    }

    // 2) التقرير الأسبوعي
    if ((day.isSunday || opts.forceWeekly) && hasFeature(org, "weekly_report") && canWrite(org, now)) {
      const key = `weekly:${org.id}:${day.date}`;
      const id = await claim(admin, org.id, "weekly", key);
      if (id === null) {
        sum.skipped++;
        continue;
      }
      try {
        const content = await weeklyHtml(admin, cfg, org, now);
        const to = content ? await recipients(admin, org.id, ["admin", "analyst"], true) : [];
        if (!content || !to.length) {
          await admin.from("email_log").update({ status: "skipped", error: content ? "no_recipients" : "no_competitors" }).eq("id", id);
          sum.skipped++;
          continue;
        }
        await sendEmail(cfg, { to, subject: `تقريرك الأسبوعي — ${org.name}`, html: content.html, text: content.text });
        await finish(admin, id, "sent", to.length);
        sum.weekly++;
      } catch (e) {
        await finish(admin, id, "failed", 0, (e as Error).message);
        sum.failed++;
        sum.errors.push(`${org.name}: ${(e as Error).message}`);
      }
    }
  }
  return sum;
}
