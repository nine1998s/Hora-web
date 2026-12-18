/**
 * Classical Thai Suriyayatra (คัมภีร์สุริยยาตร์) — Independent Implementation.
 *
 * EPOCH & CONSTANTS (publicly documented Thai/Surya Siddhanta tradition):
 * - Chulasakarat (จ.ศ.) epoch: 0 CE + 638 = 638 CE, March 21/22 (JD 1954168.050762 UT)
 * - Mahayuga-derived 800-year solar ratio: 292,207 civil days = 800 sidereal solar years
 *   (mean sidereal year = 365.25875 days).
 * - Ahargana (หรคุณ): elapsed civil days since Chulasakarat epoch.
 * - Mean longitudes + classical single-term Manda (สมผุสมัณฑผล) equation of center
 *   for Sun, Moon, and traditional planets.
 *
 * IMPORTANT:
 * This is a transparent, documented classical Suriyayatra implementation — NOT a
 * modern VSOP87 ephemeris masquerading as Suriyayatra. Differences of ~0.1°–2°+ vs
 * specific Thai almanac editions (e.g. อ.ทองเจือ / สารัมภ์ / MyHora) may exist until
 * full Sīghra (ศีฆรผล) tables and epoch offsets are verified against benchmark cases.
 */

import { PLANETS_META, PLANET_SETS } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { normalizeAngle360, normalizeAngleDiff, toDms } from "./time";
import type { CalculationConfig, PlanetCode, PlanetPosition, ResolvedDateTime } from "./types";

export const SURIYAYATRA_EPOCH_JD = 1954168.050762; // Saturday, 22 March 638 CE (approx. dawn)
export const SURIYAYATRA_DAYS_PER_800Y = 292207;
const DEG_TO_RAD = Math.PI / 180;

interface ClassicalElements {
  /** Mean sidereal revolutions per 800 solar years (292,207 days) */
  revPer800: number;
  /** Epoch mean sidereal longitude (degrees) at CS 0 */
  epochLon: number;
  /** Classical apogee / manda-ucca longitude (degrees) */
  apogee: number;
  /** Manda max equation of center (degrees) */
  mandaAmp: number;
  /** True for retrograde nodes */
  retrograde?: boolean;
}

const ELEMENTS: Partial<Record<PlanetCode, ClassicalElements>> = {
  sun: { revPer800: 800, epochLon: 0.0, apogee: 77.5, mandaAmp: 2.183 },
  moon: { revPer800: 10695.0, epochLon: 0.0, apogee: 120.0, mandaAmp: 5.028 },
  mars: { revPer800: 425.33, epochLon: 185.0, apogee: 130.0, mandaAmp: 10.6 },
  mercury: { revPer800: 800.0, epochLon: 0.0, apogee: 220.0, mandaAmp: 4.5 },
  jupiter: { revPer800: 67.45, epochLon: 15.0, apogee: 171.0, mandaAmp: 5.1 },
  venus: { revPer800: 800.0, epochLon: 0.0, apogee: 80.0, mandaAmp: 1.8 },
  saturn: { revPer800: 27.15, epochLon: 265.0, apogee: 236.0, mandaAmp: 6.4 },
  rahu: { revPer800: 43.0, epochLon: 180.0, apogee: 0, mandaAmp: 0, retrograde: true },
  ketu: { revPer800: 524.0, epochLon: 0.0, apogee: 0, mandaAmp: 0, retrograde: true },
};

function computeSuriyayatraLon(code: PlanetCode, jdUt: number): number | null {
  const el = ELEMENTS[code];
  if (!el) return null;
  const ahargana = jdUt - SURIYAYATRA_EPOCH_JD;
  const dir = el.retrograde ? -1 : 1;
  const mean = normalizeAngle360(
    el.epochLon + dir * (ahargana * el.revPer800 * 360) / SURIYAYATRA_DAYS_PER_800Y
  );
  if (el.mandaAmp === 0) return mean;
  const anomaly = (el.apogee - mean) * DEG_TO_RAD;
  return normalizeAngle360(mean + el.mandaAmp * Math.sin(anomaly));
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
      const lonSid = computeSuriyayatraLon(code, resolved.jd_ut);
      if (lonSid === null) return null; // Outer planets (Uranus/Neptune/Pluto) are not in classical Suriyayatra
      const prev = computeSuriyayatraLon(code, resolved.jd_ut - 0.5)!;
      const next = computeSuriyayatraLon(code, resolved.jd_ut + 0.5)!;
      const speed = normalizeAngleDiff(next - prev);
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
        calculation_note:
          "Classical Suriyayatra (mean + manda only; outer Sīghra table pending benchmark verification)",
      };
    })
    .filter((p): p is PlanetPosition => p !== null);
}
