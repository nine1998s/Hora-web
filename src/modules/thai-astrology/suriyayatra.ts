/**
 * Classical Thai Suriyayatra & Manat (คัมภีร์สุริยยาตร์ + คัมภีร์มานัตต์)
 * Independent 10-Planet Implementation (๑ อาทิตย์ – ๐ มฤตยู).
 *
 * PUBLIC MATHEMATICAL REFERENCES:
 * - J. C. Eade, "Rules for Interpolation in the Thai Calendar" (Appendix A)
 * - Lars Gislén (2018), Thai calendrical conventions & Chula Sakarat intercalation
 * - Classical Thai Suriyayatra shadow/anomaly tables (ตารางฉายา, รวิภุชผล, จันทรภุชผล, มันทผล, สีฆผล)
 * - Historical Bangkok Mean Time meridian reference: UTC+06:42:04 (+24,124s, ~100°31'E)
 *
 * PLANETARY COVERAGE:
 * - Sun (๑), Moon (๒): Chula Sakarat Harakhun (หรคุณ) + 292,207/800 solar cycle,
 *   703/692 Avoman lunar cycle, 3,232-day lunar apogee (อุจจพล), SUN_TABLE & MOON_TABLE.
 * - Mars (๓), Mercury (๔), Jupiter (๕), Venus (๖), Saturn (๗), Uranus (๐ มฤตยู):
 *   Classical Thai Suriyayatra + Manat (กำลังพระเคราะห์ / epoch) with two-stage
 *   SHADOW_TABLE Manda + Sīghra integer-floor corrections.
 * - Rahu (๘): 8 ราศี 12° 30' (15,150') minus mean Rahu (epoch/20 + epoch/265).
 * - Thai Ketu (๙): classical 679-day retrograde cycle (epoch offset 344).
 * - Optional extended outer planets (Neptune, Pluto): supplemented from astronomy-engine
 *   sidereal Lahiri (explicitly annotated in `calculation_note`).
 */

import * as Astronomy from "astronomy-engine";
import { PLANETS_META, PLANET_SETS } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { normalizeAngle360, normalizeAngleDiff, toDms } from "./time";
import type { CalculationConfig, PlanetCode, PlanetPosition, ResolvedDateTime } from "./types";

export const KALI_YUGA_EPOCH_JD = 588465.5;
export const CHULA_SAKARAT_EPOCH_JD = 1954168.050762;
export const BANGKOK_LMT_OFFSET_SECONDS = 6 * 3600 + 42 * 60 + 4; // UTC+06:42:04

const RAD_TO_DEG = 180 / Math.PI;
const ARC_CIRCLE = 21600; // 360° in arcminutes

/** Classical Thai Suriyayatra sine/shadow lookup tables (in arcminutes) */
const SHADOW_TABLE = [0, 244, 427, 488] as const;
const SUN_TABLE = [0, 35, 67, 94, 116, 129, 134] as const;
const MOON_TABLE = [0, 77, 148, 209, 256, 286, 296] as const;

type ClassicalPlanetCode =
  | "sun"
  | "moon"
  | "mars"
  | "mercury"
  | "jupiter"
  | "venus"
  | "saturn"
  | "rahu"
  | "ketu"
  | "uranus";

interface ManatPlanetModel {
  mean: number;
  primaryBase: number;
  anomalyOffset: number;
  denominator: number;
  scale?: number;
  fixed?: number;
}

function modulo(value: number, divisor: number): number {
  const r = value % divisor;
  return r < 0 ? r + divisor : r === 0 ? 0 : r;
}

function civilJulianDay(yearCe: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = yearCe + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

function interpolate(arc: number, step: number, table: readonly number[]): number {
  const idx = Math.floor(arc / step);
  if (idx >= table.length - 1) return table[table.length - 1];
  return table[idx] + (arc / step - idx) * (table[idx + 1] - table[idx]);
}

function interpolateTableFloor(
  arc: number,
  step: number,
  table: readonly number[],
  scale: number
): number {
  const idx = Math.floor(arc / step);
  if (idx >= table.length - 1) return table[table.length - 1] * scale;
  const numerator = table[idx] * step + (arc - idx * step) * (table[idx + 1] - table[idx]);
  return Math.floor((numerator * scale) / step);
}

function quadrant(anomaly: number): {
  arc: number;
  coArc: number;
  direction: number;
  coDirection: number;
} {
  const a = modulo(anomaly, ARC_CIRCLE);
  const q = Math.floor(a / 5400);
  const arc = [a, 10800 - a, a - 10800, ARC_CIRCLE - a][q];
  return {
    arc,
    coArc: 5400 - arc,
    direction: q < 2 ? -1 : 1,
    coDirection: q === 0 || q === 3 ? 1 : -1,
  };
}

function computeLuminaryArc(mean: number, anomaly: number, table: readonly number[]): number {
  const q = quadrant(anomaly);
  return modulo(mean + Math.floor(interpolate(q.arc, 900, table)) * q.direction, ARC_CIRCLE);
}

/** Two-stage classical Thai Suriyayatra Manda + Sīghra planetary correction */
function computeCorrectedPlanetArc(model: ManatPlanetModel, meanRavi: number): number {
  const primary = quadrant(model.primaryBase - model.anomalyOffset);
  const primaryNum = interpolateTableFloor(primary.arc, 1800, SHADOW_TABLE, 60);
  const coCorr = Math.floor(interpolate(primary.coArc, 1800, SHADOW_TABLE) + 0.5);
  const denom = model.denominator + Math.floor(coCorr / 2) * primary.coDirection;
  const first = model.primaryBase + Math.floor((primaryNum * 60) / denom) * primary.direction;

  const secondary = quadrant(
    modulo(first, ARC_CIRCLE) - (model.fixed === undefined ? meanRavi : model.mean)
  );
  const secNum = interpolateTableFloor(secondary.arc, 1800, SHADOW_TABLE, 60);
  const sineCorr = Math.floor(Math.floor(secNum / 60 + 0.5) / 3);
  const scaledDenom = model.fixed ?? Math.floor(denom * (model.scale as number));
  const secCoCorr = Math.floor(interpolate(secondary.coArc, 1800, SHADOW_TABLE) + 0.5);
  const divisor = sineCorr + scaledDenom + secCoCorr * secondary.coDirection;

  return modulo(first + Math.floor((secNum * 60) / divisor) * secondary.direction, ARC_CIRCLE);
}

/** Thaloeng Sok (วันเถลิงศก) Harakhun and fractional day seconds for Chula Sakarat year */
function thaloengSokReference(chulaSakarat: number): {
  horakhun: number;
  fractionalDaySeconds: number;
} {
  const horakhun = Math.floor((292207 * chulaSakarat + 373) / 800) + 1;
  const eq =
    chulaSakarat * 207 +
    800 *
      (Math.trunc((chulaSakarat + 38) / 100) -
        Math.trunc((chulaSakarat + 2) / 4) -
        Math.trunc((chulaSakarat + 238) / 400)) -
    4427;
  return {
    horakhun,
    fractionalDaySeconds: eq % 800 === 0 ? 0 : (eq % 800) * 108,
  };
}

/**
 * Computes all 10 classical Thai Suriyayatra planetary longitudes (in arcminutes [0, 21600))
 * from a UTC timestamp in milliseconds, evaluated in the traditional Bangkok Mean Time
 * frame (UTC+06:42:04).
 */
function computeAllSuriyayatraArcMinutes(utcMs: number): Record<ClassicalPlanetCode, number> {
  const bkkDate = new Date(utcMs + BANGKOK_LMT_OFFSET_SECONDS * 1000);
  const yearCe = bkkDate.getUTCFullYear();
  const month = bkkDate.getUTCMonth() + 1;
  const day = bkkDate.getUTCDate();
  const secondOfDay =
    bkkDate.getUTCHours() * 3600 + bkkDate.getUTCMinutes() * 60 + bkkDate.getUTCSeconds();

  const jdn = civilJulianDay(yearCe, month, day);
  const horakhun = jdn - 1954167;
  const csCandidate = yearCe + 543 - 1181;
  const thaloeng = thaloengSokReference(csCandidate);
  const chulaSakarat =
    horakhun < thaloeng.horakhun ||
    (horakhun === thaloeng.horakhun && secondOfDay <= thaloeng.fractionalDaySeconds)
      ? csCandidate - 1
      : csCandidate;

  // Sun (๑ อาทิตย์) — 292,207 / 800 solar cycle
  const solarUnits = Math.floor((secondOfDay * 800) / 86400);
  const solarCycleUnits = modulo((horakhun - 1) * 800 + solarUnits - 373, 292207);
  const solarLonUnits = modulo((horakhun - 1) * 800 - 373, 292207) + solarUnits;
  const rem = modulo(solarLonUnits, 24350);
  const meanSun = modulo(
    Math.trunc(solarLonUnits / 24350) * 1800 +
      Math.trunc(rem / 811) * 60 +
      Math.trunc(modulo(rem, 811) / 14) -
      3,
    ARC_CIRCLE
  );
  const meanRavi = modulo(meanSun - 23, ARC_CIRCLE);
  const epoch = (chulaSakarat - (solarCycleUnits >= 364 ? 610 : 611)) * ARC_CIRCLE + meanRavi;
  const sun = computeLuminaryArc(meanSun, meanSun - 4800, SUN_TABLE);

  // Moon (๒ จันทร์) — 703/692 Avoman + 3,232-day lunar apogee (อุจจพล)
  const lunarUnits = Math.floor((secondOfDay * 703) / 86400);
  const lunarCycle = modulo((horakhun - 1) * 703 + 650 + lunarUnits, 20760);
  const meanMoon = modulo(
    Math.floor(lunarCycle / 692) * 720 +
      Math.trunc(1.04 * modulo(lunarCycle, 692)) -
      40 +
      meanSun,
    ARC_CIRCLE
  );
  const apogeeDayIndex = modulo(horakhun - 1 - 621, 3232);
  const lunarAnomaly = Math.floor((apogeeDayIndex * 86400 + secondOfDay) / 12928) + 2;
  const moon = computeLuminaryArc(meanMoon, meanMoon - lunarAnomaly, MOON_TABLE);

  // Planetary Mean Longitudes (มัธยมดาวเคราะห์) from Thai Suriyayatra / Manat epoch
  const marsMean = modulo(Math.trunc(epoch / 2) + Math.floor((epoch * 16) / 505) + 5420, ARC_CIRCLE);
  const mercuryMean = modulo(Math.trunc((epoch * 7) / 46) + Math.floor(epoch * 4) + 10642, ARC_CIRCLE);
  const jupiterMean = modulo(Math.trunc(epoch / 12) + Math.floor(epoch / 1032) + 14297, ARC_CIRCLE);
  const venusMean = modulo(Math.trunc((epoch * 5) / 3) - Math.floor((epoch * 10) / 243) + 10944, ARC_CIRCLE);
  const saturnMean = modulo(Math.trunc(epoch / 30) + Math.floor((epoch * 6) / 10000) + 11944, ARC_CIRCLE);
  const uranusMean = modulo(Math.trunc(epoch / 84) + Math.floor(epoch / 7224) + 16277, ARC_CIRCLE);

  return {
    sun,
    moon,
    mars: computeCorrectedPlanetArc(
      { mean: marsMean, primaryBase: marsMean, anomalyOffset: 7620, denominator: 2700, scale: 4 / 15 },
      meanRavi
    ),
    mercury: computeCorrectedPlanetArc(
      { mean: mercuryMean, primaryBase: meanRavi, anomalyOffset: 13200, denominator: 6000, fixed: 1260 },
      meanRavi
    ),
    jupiter: computeCorrectedPlanetArc(
      { mean: jupiterMean, primaryBase: jupiterMean, anomalyOffset: 10320, denominator: 5520, scale: 3 / 7 },
      meanRavi
    ),
    venus: computeCorrectedPlanetArc(
      { mean: venusMean, primaryBase: meanRavi, anomalyOffset: 4800, denominator: 19200, fixed: 660 },
      meanRavi
    ),
    saturn: computeCorrectedPlanetArc(
      { mean: saturnMean, primaryBase: saturnMean, anomalyOffset: 14820, denominator: 3780, scale: 7 / 6 },
      meanRavi
    ),
    // Rahu (๘): 8 ราศี 12° 30' (15,150') minus mean Rahu
    rahu: modulo(15150 - modulo(Math.trunc(epoch / 20) + Math.floor(epoch / 265), ARC_CIRCLE), ARC_CIRCLE),
    // Thai Ketu (๙): 679-day retrograde cycle (epoch offset 344)
    ketu: modulo(
      ARC_CIRCLE - Math.floor((modulo(horakhun - 1 - 344, 679) * 86400 + secondOfDay) / 2716),
      ARC_CIRCLE
    ),
    uranus: computeCorrectedPlanetArc(
      { mean: uranusMean, primaryBase: uranusMean, anomalyOffset: 7440, denominator: 38640, scale: 3 / 7 },
      meanRavi
    ),
  };
}

function jdUtToUtcMs(jdUt: number): number {
  return (jdUt - 2440587.5) * 86400 * 1000;
}

/**
 * Classical Thai Suriyayatra Ketu (พระเกตุไทย — คัมภีร์สุริยยาตร์):
 * Uses Chula Sakarat Harakhun (หรคุณ), period = 679 days, epoch offset = 344,
 * evaluated in the Bangkok Mean Time reference frame (UTC+06:42:04).
 */
export function computeSuriyayatraKetuSidereal(jdUt: number): number {
  return computeAllSuriyayatraArcMinutes(jdUtToUtcMs(jdUt)).ketu / 60;
}

/** Computes Chula Sakarat year (จ.ศ.) and Harakhun (หรคุณ) from JD (UT) */
export function getChulaSakaratInfo(jdUt: number, gregorianYear: number) {
  return {
    chula_sakarat: gregorianYear - 638,
    harakhun: Math.floor(jdUt - CHULA_SAKARAT_EPOCH_JD),
    kali_ahargana: jdUt - KALI_YUGA_EPOCH_JD,
  };
}

/** Exposes classical Suriyayatra Sun sidereal longitude for Anthonathi Ascendant calculation */
export function getSuriyayatraSunSidereal(jdUt: number): number {
  return computeAllSuriyayatraArcMinutes(jdUtToUtcMs(jdUt)).sun / 60;
}

function getSiderealOuterLon(code: PlanetCode, utcDate: Date, ayanamsaDeg: number): number | null {
  const map: Partial<Record<PlanetCode, Astronomy.Body>> = {
    uranus: Astronomy.Body.Uranus,
    neptune: Astronomy.Body.Neptune,
    pluto: Astronomy.Body.Pluto,
  };
  const body = map[code];
  if (!body) return null;
  const t = Astronomy.MakeTime(utcDate);
  const v = Astronomy.RotateVector(Astronomy.Rotation_EQJ_ECT(t), Astronomy.GeoVector(body, t, true));
  const trop = normalizeAngle360(Math.atan2(v.y, v.x) * RAD_TO_DEG);
  return normalizeAngle360(trop - ayanamsaDeg);
}

const CLASSICAL_SET = new Set<string>([
  "sun",
  "moon",
  "mars",
  "mercury",
  "jupiter",
  "venus",
  "saturn",
  "rahu",
  "ketu",
  "uranus",
]);

export function getSuriyayatraPositions(
  resolved: ResolvedDateTime,
  config: CalculationConfig,
  ascSignIndex: number
): PlanetPosition[] {
  const ayanamsaRef = computeAyanamsaDeg("lahiri", resolved.jd_tt);
  const codes = PLANET_SETS[config.planet_set];
  const utcMs = resolved.utc_date.getTime();
  const halfDayMs = 12 * 3600 * 1000;

  const currArcs = computeAllSuriyayatraArcMinutes(utcMs);
  const prevArcs = computeAllSuriyayatraArcMinutes(utcMs - halfDayMs);
  const nextArcs = computeAllSuriyayatraArcMinutes(utcMs + halfDayMs);

  return codes
    .map((code): PlanetPosition | null => {
      let lonSid: number | null = null;
      let speed = 0;
      let note =
        "Classical Thai Suriyayatra & Manat (คัมภีร์สุริยยาตร์ จ.ศ. หรคุณ, Bangkok LMT +06:42:04)";

      if (CLASSICAL_SET.has(code)) {
        const key = code as ClassicalPlanetCode;
        lonSid = currArcs[key] / 60;
        speed = normalizeAngleDiff((nextArcs[key] - prevArcs[key]) / 60);
      } else {
        // Optional extended outer planets (Neptune, Pluto) supplemented from sidereal Lahiri
        lonSid = getSiderealOuterLon(code, resolved.utc_date, ayanamsaRef);
        if (lonSid === null) return null;
        const prev = getSiderealOuterLon(code, new Date(utcMs - halfDayMs), ayanamsaRef)!;
        const next = getSiderealOuterLon(code, new Date(utcMs + halfDayMs), ayanamsaRef)!;
        speed = normalizeAngleDiff(next - prev);
        note = "Supplemented from Nirayana Lahiri (astronomy-engine MIT; not in classical Suriyayatra)";
      }

      const meta = PLANETS_META[code];
      const sign_index = Math.floor(lonSid / 30) % 12;
      const degree_in_sign = lonSid - sign_index * 30;
      const nak = getNakshatraInfo(lonSid);
      const house_number = ((sign_index - ascSignIndex + 12) % 12) + 1;

      return {
        code,
        thai_numeral: meta.thai_numeral,
        symbol: meta.symbol,
        name_th: meta.name_th,
        name_en: meta.name_en,
        longitude_tropical: normalizeAngle360(lonSid + ayanamsaRef),
        longitude_sidereal: lonSid,
        longitude: lonSid,
        latitude: null,
        distance_au: null,
        speed_deg_per_day: speed,
        is_retrograde: speed < -0.0001,
        sign_index,
        degree_in_sign,
        dms: toDms(degree_in_sign),
        nakshatra_index: nak.nakshatra_index,
        nakshatra_th: nak.nakshatra_th,
        nakshatra_en: nak.nakshatra_en,
        roek_th: nak.roek_th,
        pada: nak.pada,
        house_number,
        navamsa_sign: getNavamsaSign(lonSid),
        drekkana_sign: getDrekkanaSign(lonSid),
        dasamsa_sign: getDasamsaSign(lonSid),
        calculation_note: note,
      };
    })
    .filter((p): p is PlanetPosition => p !== null);
}
