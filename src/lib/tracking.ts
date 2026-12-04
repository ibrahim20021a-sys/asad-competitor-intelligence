/**
 * تتبّع التغيّرات عبر الزمن من تواريخ بدء/إيقاف الإعلانات المحفوظة (حتمي، بلا ذكاء اصطناعي).
 * الإعلان «نشط في أسبوع» إذا بدأ قبل نهايته ولم يتوقف قبل بدايته.
 */

export interface TrackAd {
  id: string;
  start_date: string | null;
  stop_date: string | null;
  is_active: boolean;
  body: string | null;
  link_title: string | null;
  /** وقت حفظ الإعلان؛ يُستخدم حداً للتوقف إن حُفظ متوقفاً بلا تاريخ إيقاف. */
  created_at?: string | null;
}

export interface WeekPoint {
  label: string;
  weekStart: string;
  active: number;
  started: number;
  stopped: number;
}

export interface TrackEvent {
  type: "started" | "stopped";
  date: string;
  adId: string;
  text: string;
}

export interface Tracking {
  weeks: WeekPoint[];
  events: TrackEvent[];
  last7: { started: number; stopped: number };
  undatedAds: number;
}

const DAY = 86_400_000;
const WEEK = 7 * DAY;

function snippet(a: TrackAd): string {
  const t = (a.link_title || a.body || "").replace(/\s+/g, " ").trim();
  return t.length > 90 ? t.slice(0, 90) + "…" : t;
}

export function computeTracking(ads: TrackAd[], opts: { weeks?: number; now?: Date } = {}): Tracking {
  const now = opts.now ?? new Date();
  const n = opts.weeks ?? 12;
  // نهاية الفترة = نهاية اليوم الحالي؛ الأسابيع متتالية للخلف
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + DAY;
  const weeks: WeekPoint[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const ws = end - (i + 1) * WEEK;
    const we = ws + WEEK;
    let active = 0;
    let started = 0;
    let stopped = 0;
    for (const a of ads) {
      if (!a.start_date) continue;
      const s = new Date(a.start_date).getTime();
      const st = a.stop_date ? new Date(a.stop_date).getTime() : null;
      // إعلان حُفظ متوقفاً بلا تاريخ إيقاف: نعرف فقط أنه كان متوقفاً عند حفظه
      const knownStoppedBy = st ?? (!a.is_active ? (a.created_at ? new Date(a.created_at).getTime() : s) : null);
      if (s < we && (knownStoppedBy === null || knownStoppedBy >= ws)) active++;
      if (s >= ws && s < we) started++;
      if (st !== null && st >= ws && st < we) stopped++;
    }
    const d = new Date(ws);
    weeks.push({
      label: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      weekStart: d.toISOString().slice(0, 10),
      active,
      started,
      stopped,
    });
  }

  const events: TrackEvent[] = [];
  for (const a of ads) {
    if (a.start_date) events.push({ type: "started", date: a.start_date, adId: a.id, text: snippet(a) });
    if (a.stop_date && new Date(a.stop_date).getTime() <= now.getTime()) {
      events.push({ type: "stopped", date: a.stop_date, adId: a.id, text: snippet(a) });
    }
  }
  events.sort((x, y) => y.date.localeCompare(x.date));

  const since = now.getTime() - 7 * DAY;
  const last7 = {
    started: ads.filter((a) => a.start_date && new Date(a.start_date).getTime() >= since && new Date(a.start_date).getTime() <= now.getTime()).length,
    stopped: ads.filter((a) => a.stop_date && new Date(a.stop_date).getTime() >= since && new Date(a.stop_date).getTime() <= now.getTime()).length,
  };

  return { weeks, events, last7, undatedAds: ads.filter((a) => !a.start_date).length };
}
