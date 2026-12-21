/**
 * Classical Thai Suriyayatra / Surya Siddhanta — Independent 10-Planet Implementation.
 *
 * EPOCH & CONSTANTS (publicly documented Surya Siddhanta / Thai Suriyayatra tradition):
 * - Kali Yuga epoch: JD 588465.5 (18 Feb 3102 BCE).
 * - Chula Sakarat (จ.ศ.) epoch: JD 1954168.050762 (22 Mar 638 CE, Harakhun / หรคุณ reference).
 * - Mahayuga civil days: 1,577,917,828 days = 4,320,000 sidereal solar years.
 * - Sun (๑), Moon (๒ with moving apogee 488,203 rev/Mahayuga), Mars (๓), Mercury (๔),
 *   Jupiter (๕), Venus (๖), Saturn (๗): exact Surya Siddhanta Mahayuga revolutions with
 *   Manda (มัณฑผล) + Sīghra (ศีฆรผล) geocentric epicycle equations and retrograde detection.
 * - Rahu (๘): Surya Siddhanta mean ascending node (-232,238 rev/Mahayuga).
 * - Thai Ketu (๙): classical Thai retrograde cycle (524 rev / 800 yr).
 * - Uranus (๐ มฤตยู): not present in ancient Surya Siddhanta; supplemented from
 *   astronomy-engine sidereal Lahiri (explicitly annotated in `calculation_note`).
 */

import * as Astronomy from "astronomy-engine";
import { PLANETS_META, PLANET_SETS } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { normalizeAngle360, normalizeAngleDiff, toDms } from "./time";
import type { CalculationConfig, PlanetCode, PlanetPosition, ResolvedDateTime } from "./types";

export const KALI_YUGA_EPOCH_JD = 588465.5;
export const CHULA_SAKARAT_EPOCH_JD = 1954168.050762;
export const MAHAYUGA_CIVIL_DAYS = 1_577_917_828;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

type BodyKind = "sun" | "moon" | "inf" | "sup" | "node";

interface ClassicalElements {
  revPerMahayuga: number;
  kaliEpochLon: number;
  apogee: number;
  mandaDeg: number;
  sighraR?: number;
  kind: BodyKind;
}

const ELEMENTS: Partial<Record<PlanetCode, ClassicalElements>> = {
  sun:     { revPerMahayuga: 4_320_000,  kaliEpochLon: 0.0,   apogee: 77.283, mandaDeg: 2.183, kind: "sun" },
  moon:    { revPerMahayuga: 57_753_336, kaliEpochLon: 0.0,   apogee: 90.0,   mandaDeg: 5.028, kind: "moon" },
  mars:    { revPerMahayuga: 2_296_832,  kaliEpochLon: 0.0,   apogee: 130.0,  mandaDeg: 11.5,  sighraR: 235 / 360, kind: "sup" },
  mercury: { revPerMahayuga: 17_937_076, kaliEpochLon: 0.0,   apogee: 220.45, mandaDeg: 4.45,  sighraR: 133 / 360, kind: "inf" },
  jupiter: { revPerMahayuga: 364_220,    kaliEpochLon: 0.0,   apogee: 171.3,  mandaDeg: 5.1,   sighraR: 70 / 360,  kind: "sup" },
  venus:   { revPerMahayuga: 7_022_376,  kaliEpochLon: 0.0,   apogee: 79.8,   mandaDeg: 1.75,  sighraR: 260 / 360, kind: "inf" },
  saturn:  { revPerMahayuga: 146_568,    kaliEpochLon: 0.0,   apogee: 236.6,  mandaDeg: 7.6,   sighraR: 39 / 360,  kind: "sup" },
  rahu:    { revPerMahayuga: -232_238,   kaliEpochLon: 180.0, apogee: 0,      mandaDeg: 0,     kind: "node" },
};

/**
 * Classical Thai Suriyayatra Ketu (พระเกตุไทย — คัมภีร์สุริยยาตร์):
 * Uses Chula Sakarat Harakhun (หรคุณ), period = 679 days, epoch offset = 344,
 * moving retrograde (360° - (mod(harakhun - 344, 679) / 679) * 360°).
 */
export function computeSuriyayatraKetuSidereal(jdUt: number): number {
  const harakhun = jdUt - CHULA_SAKARAT_EPOCH_JD;
  const rem = (((harakhun - 344) % 679) + 679) % 679;
  return normalizeAngle360(360 - (rem / 679) * 360);
}

/** Computes Chula Sakarat year (จ.ศ.) and Harakhun (หรคุณ) from JD (UT) */
export function getChulaSakaratInfo(jdUt: number, gregorianYear: number) {
  return {
    chula_sakarat: gregorianYear - 638,
    harakhun: Math.floor(jdUt - CHULA_SAKARAT_EPOCH_JD),
    kali_ahargana: jdUt - KALI_YUGA_EPOCH_JD,
  };
}

function computeSuriyayatraLon(code: PlanetCode, jdUt: number): number | null {
  if (code === "ketu") return computeSuriyayatraKetuSidereal(jdUt);
  const el = ELEMENTS[code];
  if (!el) return null;
  const h = jdUt - KALI_YUGA_EPOCH_JD;
  const meanSun = normalizeAngle360((h * 4_320_000 * 360) / MAHAYUGA_CIVIL_DAYS);
  const mean = normalizeAngle360(el.kaliEpochLon + (h * el.revPerMahayuga * 360) / MAHAYUGA_CIVIL_DAYS);

  if (el.kind === "node") return mean;
  if (el.kind === "sun") {
    return normalizeAngle360(mean + el.mandaDeg * Math.sin((el.apogee - mean) * DEG_TO_RAD));
  }
  if (el.kind === "moon") {
    // Moving lunar apogee (Manda-ucca): 488,203 rev / Mahayuga
    const moonApogee = normalizeAngle360(el.apogee + (h * 488_203 * 360) / MAHAYUGA_CIVIL_DAYS);
    return normalizeAngle360(mean + el.mandaDeg * Math.sin((moonApogee - mean) * DEG_TO_RAD));
  }

  const r = el.sighraR ?? 0;
  if (el.kind === "inf") {
    // Authentic 4-step Surya Siddhanta inferior planet (Mercury/Venus):
    // Manda applies to geocentric mean (meanSun), Sīghra uses heliocentric `mean`.
    const eqS1 = Math.atan2(r * Math.sin((mean - meanSun) * DEG_TO_RAD), 1 + r * Math.cos((mean - meanSun) * DEG_TO_RAD)) * RAD_TO_DEG;
    const m1 = normalizeAngle360(meanSun + 0.5 * eqS1);
    const m2 = normalizeAngle360(m1 + 0.5 * el.mandaDeg * Math.sin((el.apogee - m1) * DEG_TO_RAD));
    const m3 = normalizeAngle360(meanSun + el.mandaDeg * Math.sin((el.apogee - m2) * DEG_TO_RAD));
    const eqS2 = Math.atan2(r * Math.sin((mean - m3) * DEG_TO_RAD), 1 + r * Math.cos((mean - m3) * DEG_TO_RAD)) * RAD_TO_DEG;
    return normalizeAngle360(m3 + eqS2);
  }
  // Superior planets (Mars/Jupiter/Saturn): Manda on heliocentric mean + Sīghra parallax
  const helio = normalizeAngle360(mean + el.mandaDeg * Math.sin((el.apogee - mean) * DEG_TO_RAD));
  const kappa = (meanSun - helio) * DEG_TO_RAD;
  const eqS = Math.atan2(r * Math.sin(kappa), 1 + r * Math.cos(kappa)) * RAD_TO_DEG;
  return normalizeAngle360(helio + eqS);
}

/** Exposes Suriyayatra Sun sidereal longitude for Anthonathi Ascendant calculation */
export function getSuriyayatraSunSidereal(jdUt: number): number {
  return computeSuriyayatraLon("sun", jdUt) ?? 0;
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

export function getSuriyayatraPositions(
  resolved: ResolvedDateTime,
  config: CalculationConfig,
  ascSignIndex: number
): PlanetPosition[] {
  const ayanamsaRef = computeAyanamsaDeg("lahiri", resolved.jd_tt);
  const codes = PLANET_SETS[config.planet_set];

  return codes
    .map((code): PlanetPosition | null => {
      let lonSid = computeSuriyayatraLon(code, resolved.jd_ut);
      let speed = 0;
      let note = "Surya Siddhanta Mahayuga Manda + Sīghra (UNVERIFIED vs MyHora)";

      if (lonSid !== null) {
        const prev = computeSuriyayatraLon(code, resolved.jd_ut - 0.5)!;
        const next = computeSuriyayatraLon(code, resolved.jd_ut + 0.5)!;
        speed = normalizeAngleDiff(next - prev);
      } else {
        // Supplement outer planets (e.g. Uranus ๐) from sidereal ephemeris like standard Thai 10-planet charts
        lonSid = getSiderealOuterLon(code, resolved.utc_date, ayanamsaRef);
        if (lonSid === null) return null;
        const prevDate = new Date(resolved.utc_date.getTime() - 12 * 3600 * 1000);
        const nextDate = new Date(resolved.utc_date.getTime() + 12 * 3600 * 1000);
        const prev = getSiderealOuterLon(code, prevDate, ayanamsaRef)!;
        const next = getSiderealOuterLon(code, nextDate, ayanamsaRef)!;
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
