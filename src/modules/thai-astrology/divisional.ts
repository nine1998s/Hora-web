import { NAKSHATRAS, PLANETS_META, ZODIAC_SIGNS_META } from "./constants";
import { normalizeAngle360 } from "./time";
import type { PlanetCode, TanuSesResult } from "./types";

/** 27 Nakshatras × 4 Padas = 108 equal divisions (each 3°20' = 3.333333°) */
export function getNakshatraInfo(siderealLon: number) {
  const lon = normalizeAngle360(siderealLon);
  const nakSpan = 360 / 27; // 13°20'
  const nakshatra_index = Math.floor(lon / nakSpan) % 27;
  const withinNak = lon - nakshatra_index * nakSpan;
  const pada = (Math.floor(withinNak / (nakSpan / 4)) % 4) + 1;
  const meta = NAKSHATRAS[nakshatra_index];
  return {
    nakshatra_index,
    nakshatra_th: meta.th,
    nakshatra_en: meta.en,
    roek_th: meta.roek_th,
    lord: meta.lord,
    pada,
    fraction_elapsed: withinNak / nakSpan,
  };
}

/**
 * นวางค์จักร (D9 Navamsa) — Parashara / Standard Thai continuous 108-pada count from Aries (เมษ).
 * Fire signs start from Aries (0), Earth from Capricorn (9), Air from Libra (6), Water from Cancer (3).
 * Equivalently: floor(normalizeAngle360(lon) / (30/9)) % 12.
 */
export function getNavamsaSign(lon: number): number {
  const norm = normalizeAngle360(lon);
  return Math.floor(norm / (30 / 9)) % 12;
}

/**
 * ตรียางค์จักร (D3 Drekkana) — Parashara / Standard Thai:
 * 0°–10° -> same sign (+0), 10°–20° -> 5th sign (+4), 20°–30° -> 9th sign (+8).
 */
export function getDrekkanaSign(lon: number): number {
  const norm = normalizeAngle360(lon);
  const sign = Math.floor(norm / 30) % 12;
  const part = Math.floor((norm % 30) / 10) % 3;
  return (sign + part * 4) % 12;
}

/**
 * ทศมังศ์ (D10 Dasamsa) — Parashara:
 * Odd signs (Aries=0, Gemini=2, ...) start from same sign; even signs start from 9th (+8).
 */
export function getDasamsaSign(lon: number): number {
  const norm = normalizeAngle360(lon);
  const sign = Math.floor(norm / 30) % 12;
  const part = Math.floor((norm % 30) / 3) % 10;
  const isOdd = sign % 2 === 0;
  return (sign + (isOdd ? 0 : 8) + part) % 12;
}

/**
 * ตนุเศษ (Tanu-ses — Thai astrology standard counting formula):
 * 1. Find the lord of the Ascendant sign (เจ้าเรือนตนุ) and count inclusively from Ascendant to that lord's sign = A.
 * 2. Count inclusively from the lord's sign by A signs = B (standard Thai ตนุเศษ variant).
 * 3. Return the ruling planet of sign B.
 */
export function computeTanuSes(
  ascSignIndex: number,
  planetSignMap: Partial<Record<PlanetCode, number>>,
  moonSignIndex: number
): TanuSesResult | null {
  const ascRuler = ZODIAC_SIGNS_META[ascSignIndex]?.ruler;
  if (!ascRuler) return null;
  const rulerSign = planetSignMap[ascRuler];
  if (rulerSign === undefined) return null;
  const count = ((rulerSign - ascSignIndex + 12) % 12) + 1;
  const targetSign = (rulerSign + count - 1) % 12;
  const tanuPlanet = ZODIAC_SIGNS_META[targetSign].ruler;
  const meta = PLANETS_META[tanuPlanet];
  return {
    moon_sign_index: moonSignIndex,
    asc_sign_index: ascSignIndex,
    remainder: count,
    planet_code: tanuPlanet,
    thai_numeral: meta.thai_numeral,
    planet_name_th: meta.name_th,
    formula_note: "นับจากลัคนาไปหาดาวเจ้าเรือนตนุ (A ราศี) แล้วนับต่อจากดาวเจ้าเรือนตนุไปอีก A ราศี",
  };
}
