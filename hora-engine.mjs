/**
 * ARMKANGHORA — ดวงยามโหรทายหนู (Horathainu) Calculation Engine
 * Independent ES module implementing the exact developer specification.
 *
 * Non-negotiable rules:
 * - Timezone: Asia/Bangkok (UTC+7)
 * - Astrological day starts at 06:00:01 and ends at 06:00:00 next day.
 * - 7 weekdays × 16 Yams = 112 charts (DATA[day][idx]).
 * - Each Yam = 90 min (5,400 s) = 12 cells × 7m 30s (450 s).
 */

export const ENGINE_VERSION = "1.0.0-verified";
export const TIMEZONE = "Asia/Bangkok";

export const WEEKDAYS_TH = [
  "อาทิตย์",
  "จันทร์",
  "อังคาร",
  "พุธ",
  "พฤหัสบดี",
  "ศุกร์",
  "เสาร์",
];

export const WEEKDAYS_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const SIGNS = [
  "เมษ",
  "พฤษภ",
  "มิถุน",
  "กรกฎ",
  "สิงห์",
  "กันย์",
  "ตุลย์",
  "พิจิก",
  "ธนู",
  "มังกร",
  "กุมภ์",
  "มีน",
];

export const SIGNS_EN = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
];

export const SIGN_SYMBOLS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

export const HOUSES = [
  "ตนุ",
  "กดุมพะ",
  "สหัชชะ",
  "พันธุ",
  "ปุตตะ",
  "อริ",
  "ปัตนิ",
  "มรณะ",
  "ศุภะ",
  "กัมมะ",
  "ลาภะ",
  "วินาศ",
];

export const HOUSES_EN = [
  "Tanu (Self)",
  "Kadumpha (Wealth)",
  "Sahatcha (Peers)",
  "Phanthu (Home)",
  "Putta (Creativity)",
  "Ari (Obstacles)",
  "Patni (Partner)",
  "Marana (Change)",
  "Supha (Fortune)",
  "Kamma (Career)",
  "Lapha (Gains)",
  "Winat (Hidden)",
];

export const PLANETS = {
  "0": { digit: "0", thaiNumeral: "๐", name_th: "มฤตยู", name_en: "Uranus" },
  "1": { digit: "1", thaiNumeral: "๑", name_th: "อาทิตย์", name_en: "Sun" },
  "2": { digit: "2", thaiNumeral: "๒", name_th: "จันทร์", name_en: "Moon" },
  "3": { digit: "3", thaiNumeral: "๓", name_th: "อังคาร", name_en: "Mars" },
  "4": { digit: "4", thaiNumeral: "๔", name_th: "พุธ", name_en: "Mercury" },
  "5": { digit: "5", thaiNumeral: "๕", name_th: "พฤหัสบดี", name_en: "Jupiter" },
  "6": { digit: "6", thaiNumeral: "๖", name_th: "ศุกร์", name_en: "Venus" },
  "7": { digit: "7", thaiNumeral: "๗", name_th: "เสาร์", name_en: "Saturn" },
  "8": { digit: "8", thaiNumeral: "๘", name_th: "ราหู", name_en: "Rahu" },
  "9": { digit: "9", thaiNumeral: "๙", name_th: "เกตุ", name_en: "Ketu" },
};

export const mod = (x, n) => ((x % n) + n) % n;

export function toThaiDigits(str) {
  return String(str).replace(/[0-9]/g, (d) => PLANETS[d]?.thaiNumeral ?? d);
}

export function decodePlanets(digitString) {
  if (!digitString) return [];
  return [...digitString].map((d) => PLANETS[d]).filter(Boolean);
}

export function formatSecDot(totalSec) {
  const s = mod(Math.floor(totalSec), 86400);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}.${mm}.${ss}`;
}

export function formatSecColon(totalSec) {
  const s = mod(Math.floor(totalSec), 86400);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function getCellInterval(idx, k) {
  const base = 21600 + idx * 5400;
  const startSec = mod(base + k * 450 + 1, 86400);
  const endSec = mod(base + (k + 1) * 450, 86400);
  return {
    startSec,
    endSec,
    start: formatSecDot(startSec),
    end: formatSecDot(endSec),
    startColon: formatSecColon(startSec),
    endColon: formatSecColon(endSec),
  };
}

/**
 * Extracts Thailand (Asia/Bangkok) wall-clock components from a Date instance.
 */
export function getBangkokParts(date = new Date()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new Error("Invalid Date instance supplied to getBangkokParts");
  }
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const pick = (t) => parts.find((p) => p.type === t)?.value;
  const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const rawHour = Number(pick("hour"));
  const h = rawHour === 24 ? 0 : rawHour;
  const m = Number(pick("minute"));
  const s = Number(pick("second"));
  const civilDay = weekdayMap[pick("weekday")];
  const year = Number(pick("year"));
  const month = Number(pick("month"));
  const dayOfMonth = Number(pick("day"));
  return {
    year,
    month,
    dayOfMonth,
    civilDay,
    h,
    m,
    s,
    dateStr: `${year}-${String(month).padStart(2, "0")}-${String(dayOfMonth).padStart(2, "0")}`,
    timeStr: formatSecColon(h * 3600 + m * 60 + s),
  };
}

/**
 * Parses time strings in HH:MM, HH:MM:SS, or HH.MM.SS (and HH.MM) format.
 */
export function parseTimeString(input) {
  if (typeof input !== "string") {
    throw new Error("Time must be a string in HH:MM, HH:MM:SS, or HH.MM.SS format");
  }
  const trimmed = input.trim();
  const colonMatch = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  const dotMatch = trimmed.match(/^(\d{1,2})\.(\d{2})(?:\.(\d{2}))?$/);
  const match = colonMatch || dotMatch;
  if (!match) {
    throw new Error(`Invalid time format: "${input}". Expected HH:MM, HH:MM:SS, or HH.MM.SS`);
  }
  const h = Number(match[1]);
  const m = Number(match[2]);
  const s = match[3] !== undefined ? Number(match[3]) : 0;
  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) {
    throw new Error(`Time out of range: "${input}"`);
  }
  return { h, m, s };
}

function computeFromDayAndHMS(day, h, m, s, data, meta) {
  if (!data || !Array.isArray(data) || data.length !== 7) {
    throw new Error("Valid 7×16 Horathainu DATA array is required");
  }
  const sec = h * 3600 + m * 60 + s;
  const elapsed = mod(sec - 21601, 86400);
  const idx = Math.floor(elapsed / 5400);
  const offset = elapsed % 5400;
  const yam = (idx % 8) + 1;
  const period = idx < 8 ? "กลางวัน" : "กลางคืน";
  const periodEn = idx < 8 ? "Daytime" : "Nighttime";
  const chart = data[day][idx];
  const k = Math.floor(offset / 450);
  const activeCell = (chart.first + k) % 12;
  const asc = chart.asc;
  const planets = chart.cells[activeCell];
  const chartIndex = day * 16 + idx;
  const secondsToNextCell = 450 - (offset % 450);
  const secondsToNextYam = 5400 - offset;
  const cellInterval = getCellInterval(idx, k);
  const base = 21600 + idx * 5400;
  const yamStart = formatSecDot(base + 1);
  const yamEnd = formatSecDot(base + 5400);

  return {
    version: ENGINE_VERSION,
    mode: meta.mode,
    timezone: TIMEZONE,
    dateStr: meta.dateStr ?? null,
    timeStr: formatSecColon(sec),
    h,
    m,
    s,
    sec,
    civilDay: meta.civilDay ?? day,
    day,
    dayNameTh: WEEKDAYS_TH[day],
    dayNameEn: WEEKDAYS_EN[day],
    elapsed,
    idx,
    offset,
    yam,
    period,
    periodEn,
    isDaytime: idx < 8,
    yamStart,
    yamEnd,
    k,
    activeCell,
    activeSignTh: SIGNS[activeCell],
    activeSignEn: SIGNS_EN[activeCell],
    activeHouseTh: HOUSES[mod(activeCell - asc, 12)],
    activeHouseEn: HOUSES_EN[mod(activeCell - asc, 12)],
    asc,
    ascSignTh: SIGNS[asc],
    ascSignEn: SIGNS_EN[asc],
    first: chart.first,
    planets,
    planetList: decodePlanets(planets),
    chartIndex,
    secondsToNextCell,
    secondsToNextYam,
    cellInterval,
    chart,
  };
}

/**
 * LIVE mode calculation from a Date (always interpreted in Asia/Bangkok).
 */
export function getHoraLive(dateOrData, maybeData) {
  let date = new Date();
  let data = maybeData;
  if (Array.isArray(dateOrData)) {
    data = dateOrData;
  } else if (dateOrData !== undefined) {
    date = dateOrData;
  }
  const { civilDay, h, m, s, dateStr } = getBangkokParts(date);
  const sec = h * 3600 + m * 60 + s;
  const day = mod(civilDay - (sec <= 21600 ? 1 : 0), 7);
  return computeFromDayAndHMS(day, h, m, s, data, {
    mode: "LIVE",
    civilDay,
    dateStr,
  });
}

/**
 * MANUAL mode calculation.
 * Directly uses `astrologicalDay` (0=Sun..6=Sat) WITHOUT subtracting a day.
 * Preserves the exact 06:00:01 Yam boundary convention.
 */
export function getHoraManual(astrologicalDay, timeInput, data) {
  if (!Number.isInteger(astrologicalDay) || astrologicalDay < 0 || astrologicalDay > 6) {
    throw new Error(`Invalid astrological weekday: ${astrologicalDay}. Expected integer 0–6.`);
  }
  const { h, m, s } =
    typeof timeInput === "object" && timeInput !== null
      ? {
          h: Number(timeInput.h),
          m: Number(timeInput.m),
          s: Number(timeInput.s ?? 0),
        }
      : parseTimeString(timeInput);

  if (
    !Number.isInteger(h) ||
    !Number.isInteger(m) ||
    !Number.isInteger(s) ||
    h < 0 ||
    h > 23 ||
    m < 0 ||
    m > 59 ||
    s < 0 ||
    s > 59
  ) {
    throw new Error("Invalid manual time components");
  }

  return computeFromDayAndHMS(astrologicalDay, h, m, s, data, {
    mode: "MANUAL",
    civilDay: astrologicalDay,
  });
}

/**
 * Returns 12 outer-ring labels for 'time' | 'zodiac' | 'house' mode.
 * Pure function — never mutates the chart.
 */
export function getRingLabels(chart, mode = "time", locale = "th") {
  if (!chart || !Array.isArray(chart.cells) || chart.cells.length !== 12) {
    throw new Error("Valid 12-cell chart is required for getRingLabels");
  }
  if (mode === "time") {
    return [...chart.sourceTimes];
  }
  if (mode === "zodiac") {
    return locale === "en" ? [...SIGNS_EN] : [...SIGNS];
  }
  if (mode === "house") {
    const src = locale === "en" ? HOUSES_EN : HOUSES;
    return Array.from({ length: 12 }, (_, i) => src[mod(i - chart.asc, 12)]);
  }
  throw new Error(`Unknown ring mode: "${mode}". Expected "time", "zodiac", or "house".`);
}
