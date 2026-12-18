const WEEKDAYS_TH = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"] as const;
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

export interface TimeWindow {
  index: number; // 0..7
  period_number: number; // 1..8
  start: string;
  end: string;
  is_daytime: boolean;
}

function fmt(mins: number): string {
  const n = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}

export function buildRecordedIso(date: string, time: string, timezone: string): string {
  const offset = timezone === "Asia/Bangkok" ? "+07:00" : timezone === "UTC" ? "Z" : "+07:00";
  return `${date}T${time.slice(0, 5)}:00${offset}`;
}

export function getWeekdayLabels(date: string): { index: number; th: string; en: string } {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const idx = dt.getUTCDay();
  return { index: idx, th: WEEKDAYS_TH[idx], en: WEEKDAYS_EN[idx] };
}

/**
 * Splits conventional 12-hour daytime (06:00–18:00) or nighttime (18:00–06:00)
 * into 8 equal 90-minute structural windows. Pure deterministic clock arithmetic;
 * does NOT assign unverified ARMKANGHORA planetary/house predictions.
 */
export function buildEightPeriodWindows(timeHHmm: string): {
  is_daytime: boolean;
  active_index: number;
  windows: TimeWindow[];
} {
  const [h, m] = timeHHmm.split(":").map(Number);
  const total = h * 60 + m;
  const is_daytime = total >= 360 && total < 1080; // 06:00–18:00
  const baseStart = is_daytime ? 360 : 1080;

  const windows: TimeWindow[] = Array.from({ length: 8 }, (_, i) => ({
    index: i,
    period_number: i + 1,
    start: fmt(baseStart + i * 90),
    end: fmt(baseStart + (i + 1) * 90),
    is_daytime,
  }));

  const elapsed = is_daytime ? total - 360 : total >= 1080 ? total - 1080 : total + 1440 - 1080;
  const active_index = Math.min(7, Math.max(0, Math.floor(elapsed / 90)));

  return { is_daytime, active_index, windows };
}

export function getCurrentBangkokDateTime(): { date: string; time: string } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const hour = pick("hour") === "24" ? "00" : pick("hour");
  return {
    date: `${pick("year")}-${pick("month")}-${pick("day")}`,
    time: `${hour}:${pick("minute")}`,
  };
}
