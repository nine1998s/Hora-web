import type { CalendarEra, DmsValue, ResolvedDateTime } from "./types";

export const BE_OFFSET = 543;

export function toGregorianYear(year: number, era: CalendarEra): number {
  return era === "BE" ? year - BE_OFFSET : year;
}

export function toBuddhistYear(gregorianYear: number): number {
  return gregorianYear + BE_OFFSET;
}

export function isLeapYear(gregorianYear: number): boolean {
  return (gregorianYear % 4 === 0 && gregorianYear % 100 !== 0) || gregorianYear % 400 === 0;
}

export function daysInMonth(gregorianYear: number, month: number): number {
  const table = [31, isLeapYear(gregorianYear) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return table[month - 1] ?? 0;
}

/** Normalizes any angle to [0, 360) */
export function normalizeAngle360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

/** Normalizes angular difference to (-180, 180] */
export function normalizeAngleDiff(deg: number): number {
  let r = ((deg + 180) % 360 + 360) % 360 - 180;
  if (r === -180) r = 180;
  return r;
}

export function toDms(degInSign: number, maxDeg = 30): DmsValue {
  const norm = Math.max(0, degInSign);
  const maxSec = maxDeg * 3600 - 1; // e.g. 29° 59' 59" so sign degree never rounds to 30° 00' 00"
  const totalSec = Math.min(maxSec, Math.round(norm * 3600));
  const degrees = Math.floor(totalSec / 3600);
  const rem = totalSec % 3600;
  const minutes = Math.floor(rem / 60);
  const seconds = rem % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    degrees,
    minutes,
    seconds,
    formatted: `${p(degrees)}° ${p(minutes)}' ${p(seconds)}"`,
    short: `${p(degrees)}°${p(minutes)}'`,
  };
}

/** Validates an IANA timezone string using Intl */
export function isValidIanaTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the UTC offset in minutes (e.g. +420 for Asia/Bangkok, -240 for EDT)
 * for a given UTC instant in the specified IANA timezone (historically accurate via ICU tzdata).
 */
export function getTimezoneOffsetMinutes(utcDate: Date, timeZone: string): number {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(utcDate).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour === "24" ? 0 : parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );
  return Math.round((asUtc - utcDate.getTime()) / 60000);
}

/**
 * Converts a local wall-clock date/time in an IANA timezone to the exact UTC Date,
 * iterating twice to resolve DST transition boundaries cleanly.
 */
export function localWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  timeZone: string
): { utcDate: Date; offsetMinutes: number; isDst: boolean } {
  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  let offset = getTimezoneOffsetMinutes(new Date(naiveUtcMs), timeZone);
  let resolvedMs = naiveUtcMs - offset * 60000;
  const offset2 = getTimezoneOffsetMinutes(new Date(resolvedMs), timeZone);
  if (offset2 !== offset) {
    offset = offset2;
    resolvedMs = naiveUtcMs - offset * 60000;
  }
  const janOffset = getTimezoneOffsetMinutes(new Date(Date.UTC(year, 0, 15, 12)), timeZone);
  const julOffset = getTimezoneOffsetMinutes(new Date(Date.UTC(year, 6, 15, 12)), timeZone);
  const stdOffset = Math.min(janOffset, julOffset);
  const isDst = janOffset !== julOffset && offset > stdOffset;
  return { utcDate: new Date(resolvedMs), offsetMinutes: offset, isDst };
}

export function formatUtcOffset(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `UTC${sign}${hh}:${mm}`;
}

/** Julian Day (UT) from UTC Date */
export function dateToJulianDay(utcDate: Date): number {
  return utcDate.getTime() / 86400000 + 2440587.5;
}

/**
 * Historical & near-future ΔT (TT - UT) in seconds using NASA/Espenak & Meeus
 * piecewise polynomials (1900–2050). Accuracy ~±1s across 1900–2020.
 */
export function approxDeltaTSeconds(year: number): number {
  if (year >= 2005 && year <= 2050) {
    const t = year - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (year >= 1986 && year < 2005) {
    const t = year - 2000;
    return (
      63.86 +
      0.3345 * t -
      0.060374 * t * t +
      0.0017275 * t ** 3 +
      0.000651814 * t ** 4 +
      0.00002373599 * t ** 5
    );
  }
  if (year >= 1961 && year < 1986) {
    const t = year - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - t ** 3 / 718;
  }
  if (year >= 1941 && year < 1961) {
    const t = year - 1950;
    return 29.07 + 0.407 * t - (t * t) / 233 + t ** 3 / 2547;
  }
  if (year >= 1920 && year < 1941) {
    const t = year - 1920;
    return 21.2 + 0.84493 * t - 0.0761 * t * t + 0.0020936 * t ** 3;
  }
  if (year >= 1900 && year < 1920) {
    const t = year - 1900;
    return (
      -2.79 +
      1.494119 * t -
      0.0598939 * t * t +
      0.0061966 * t ** 3 -
      0.000197 * t ** 4
    );
  }
  return 69.0;
}

/** Greenwich Mean Sidereal Time (GMST) in degrees [0, 360) — IAU 1982 */
export function julianDayToGmstDeg(jdUt: number): number {
  const T = (jdUt - 2451545.0) / 36525.0;
  const gmst =
    280.46061837 +
    360.98564736629 * (jdUt - 2451545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38710000.0;
  return normalizeAngle360(gmst);
}

/** Mean obliquity of the ecliptic in degrees (Meeus Ch. 22) */
export function meanObliquityDeg(jdTt: number): number {
  const T = (jdTt - 2451545.0) / 36525.0;
  const arcsec = 84381.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T ** 3;
  return arcsec / 3600;
}

export function resolveDateTime(params: {
  calendar_era: CalendarEra;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  iana_timezone: string;
  wednesday_night_rahu: boolean;
}): ResolvedDateTime {
  const gYear = toGregorianYear(params.year, params.calendar_era);
  const maxDay = daysInMonth(gYear, params.month);
  if (params.month < 1 || params.month > 12 || params.day < 1 || params.day > maxDay) {
    throw new Error(`Invalid date: ${params.year}-${params.month}-${params.day} (${params.calendar_era})`);
  }
  if (!isValidIanaTimezone(params.iana_timezone)) {
    throw new Error(`Invalid IANA timezone: ${params.iana_timezone}`);
  }

  const { utcDate, offsetMinutes, isDst } = localWallTimeToUtc(
    gYear,
    params.month,
    params.day,
    params.hour,
    params.minute,
    params.second,
    params.iana_timezone
  );

  const jd_ut = dateToJulianDay(utcDate);
  const deltaT = approxDeltaTSeconds(gYear + (params.month - 0.5) / 12);
  const jd_tt = jd_ut + deltaT / 86400;
  const gmst_deg = julianDayToGmstDeg(jd_ut);

  const civil_weekday = new Date(Date.UTC(gYear, params.month - 1, params.day)).getUTCDay();
  const secOfDay = params.hour * 3600 + params.minute * 60 + params.second;
  // Thai astrological day begins at 06:00:01 local time (00:00:00–06:00:00 belongs to previous day)
  const astro_weekday = (civil_weekday - (secOfDay <= 21600 ? 1 : 0) + 7) % 7;

  let taksa_day_index = astro_weekday;
  // Wednesday night (พุธกลางคืน/ราหู): Wed 18:00:01 – Thu 06:00:00
  if (params.wednesday_night_rahu && astro_weekday === 3) {
    const isNight = secOfDay >= 64801 || secOfDay <= 21600;
    if (isNight) taksa_day_index = 7;
  }

  const p = (n: number) => String(n).padStart(2, "0");
  return {
    calendar_era: params.calendar_era,
    original_date_str: `${params.year}-${p(params.month)}-${p(params.day)}`,
    original_time_str: `${p(params.hour)}:${p(params.minute)}:${p(params.second)}`,
    gregorian: { year: gYear, month: params.month, day: params.day },
    buddhist_year: toBuddhistYear(gYear),
    iana_timezone: params.iana_timezone,
    utc_offset_minutes: offsetMinutes,
    utc_offset_label: formatUtcOffset(offsetMinutes),
    is_dst: isDst,
    utc_iso: utcDate.toISOString(),
    utc_date: utcDate,
    jd_ut,
    jd_tt,
    gmst_deg,
    civil_weekday,
    astro_weekday,
    taksa_day_index,
  };
}
