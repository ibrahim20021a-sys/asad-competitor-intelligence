const dateFmt = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { year: "numeric", month: "short", day: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function fmtDate(v: string | null | undefined): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

export function fmtDateTime(v: string | null | undefined): string {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
}

export function fmtNum(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(n);
}

export function fmtMoney(n: number | null | undefined, currency = "USD"): string {
  if (n === null || n === undefined) return "—";
  return `${fmtNum(n, n < 100 ? 2 : 0)} ${currency}`;
}

export function daysSince(v: string | null | undefined, now = new Date()): number | null {
  if (!v) return null;
  return Math.max(0, Math.round((now.getTime() - new Date(v).getTime()) / 86_400_000));
}

export const PLATFORM_LABELS: Record<string, string> = {
  facebook: "فيسبوك",
  instagram: "إنستغرام",
  messenger: "ماسنجر",
  audience_network: "Audience Network",
  threads: "ثريدز",
  whatsapp: "واتساب",
  tiktok: "تيك توك",
};

export function platformLabel(p: string): string {
  return PLATFORM_LABELS[p.toLowerCase()] ?? p;
}
