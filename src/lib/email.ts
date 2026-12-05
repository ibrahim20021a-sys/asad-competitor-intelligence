import "server-only";
import { getSettings } from "@/lib/settings";

export interface EmailConfig {
  apiKey: string | null;
  from: string;
  siteUrl: string;
}

export async function getEmailConfig(): Promise<EmailConfig> {
  const s = await getSettings(["resend_api_key", "email_from", "site_url"]);
  return {
    apiKey: s.resend_api_key,
    from: s.email_from ?? "اصعد CI <onboarding@resend.dev>",
    siteUrl: (s.site_url ?? "https://asad-competitor-intelligence.vercel.app").replace(/\/+$/, ""),
  };
}

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("إرسال الإيميل غير مفعّل: أضف مفتاح Resend من «إعدادات API».");
  }
}

/** إرسال عبر Resend REST API. يرمي خطأ واضحاً عند الفشل. */
export async function sendEmail(
  cfg: EmailConfig,
  msg: { to: string[]; subject: string; html: string; text: string },
): Promise<void> {
  if (!cfg.apiKey) throw new EmailNotConfiguredError();
  if (!msg.to.length) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${cfg.apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: cfg.from, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend ${res.status}: ${body.slice(0, 300)}`);
  }
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** قالب HTML عربي بهوية المنصة (أسود/ذهبي) بأنماط مضمّنة تناسب برامج البريد. */
export function layout(opts: { title: string; bodyHtml: string; cta?: { label: string; url: string }; footerUrl: string }): string {
  const cta = opts.cta
    ? `<p style="margin:28px 0 8px"><a href="${esc(opts.cta.url)}" style="background:#d4af37;color:#000;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px;display:inline-block">${esc(opts.cta.label)}</a></p>`
    : "";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#0a0a0c;font-family:Tahoma,Arial,sans-serif;color:#e8e8ea">
<div style="max-width:600px;margin:0 auto;padding:24px">
  <div style="font-size:20px;font-weight:bold;color:#d4af37;margin-bottom:20px">اصعد CI</div>
  <div style="background:#111114;border:1px solid #2a2a30;border-radius:16px;padding:24px;line-height:1.9;font-size:15px">
    <h1 style="font-size:19px;margin:0 0 12px;color:#fff">${esc(opts.title)}</h1>
    ${opts.bodyHtml}
    ${cta}
  </div>
  <p style="font-size:12px;color:#77777f;margin-top:18px;line-height:1.8">
    وصلتك هذه الرسالة لأنك مشترك في منصة اصعد CI. لإيقاف التقارير الأسبوعية افتح <a href="${esc(opts.footerUrl)}" style="color:#d4af37">حسابي</a>.<br>
    البيانات من مكتبة إعلانات Meta العامة. المنصة غير تابعة لـ Meta.
  </p>
</div></body></html>`;
}
