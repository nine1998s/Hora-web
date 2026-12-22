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
 * นวางค์จักร (D9 Navamsa) — ARMKANGHORA exact integer-arcminute formula:
 * Each zodiac sign (0..11) is divided into 9 Navamsas of 3°20' (200 arcminutes) each = 108 total.
 * Half-open interval [start, end): e.g. Aries 3°19' -> Navamsa 1 (Aries), Aries 3°20' -> Navamsa 2 (Taurus).
 */
export function getNavamsaInfo(lon: number): {
  d1Sign: number;
  navamsaNo: number; // 1..9
  d9Sign: number; // 0..11
} {
  const norm = normalizeAngle360(lon);
  // Add tiny 1e-6 arcmin guard so exact rational boundaries (e.g. 3 + 20/60) never fall to 199.9999999
  const totalArcMin = Math.floor(norm * 60 + 1e-6) % 21600;
  const d1Sign = Math.floor(totalArcMin / 1800) % 12;
  const withinSignMin = totalArcMin % 1800; // degree * 60 + minute (0..1799)
  const j = Math.floor(withinSignMin / 200); // 0..8
  return {
    d1Sign,
    navamsaNo: j + 1,
    d9Sign: (d1Sign * 9 + j) % 12,
  };
}

export function getNavamsaSign(lon: number): number {
  return getNavamsaInfo(lon).d9Sign;
}

/**
 * ตรียางค์จักร (D3 Drekkana) — Parashara / Standard Thai:
 * Each sign is divided into 3 Triyangs of 10°00' (600 arcminutes) each = 36 total.
 * 0°–9°59' -> same sign (+0), 10°–19°59' -> 5th sign (+4), 20°–29°59' -> 9th sign (+8).
 */
export function getDrekkanaInfo(lon: number): {
  d1Sign: number;
  triyangNo: number; // 1..3
  d3Sign: number; // 0..11
} {
  const norm = normalizeAngle360(lon);
  const totalArcMin = Math.floor(norm * 60 + 1e-6) % 21600;
  const d1Sign = Math.floor(totalArcMin / 1800) % 12;
  const withinSignMin = totalArcMin % 1800;
  const part = Math.floor(withinSignMin / 600) % 3;
  return {
    d1Sign,
    triyangNo: part + 1,
    d3Sign: (d1Sign + part * 4) % 12,
  };
}

export function getDrekkanaSign(lon: number): number {
  return getDrekkanaInfo(lon).d3Sign;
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
