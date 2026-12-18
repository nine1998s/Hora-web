/**
 * Classical Thai Suriyayatra / Surya Siddhanta — Independent Implementation.
 *
 * EPOCH & CONSTANTS (publicly documented Surya Siddhanta / Thai Suriyayatra tradition):
 * - Kali Yuga epoch: JD 588465.5 (18 Feb 3102 BCE, midnight Ujjain / standard Siddhanta anchor).
 * - Chula Sakarat (จ.ศ.) epoch: JD 1954168.050762 (22 Mar 638 CE, Harakhun / หรคุณ reference).
 * - Mahayuga civil days: 1,577,917,828 days = 4,320,000 sidereal solar years.
 * - Implemented bodies: Sun (อาทิตย์), Moon (จันทร์), Rahu (ราหู), and Thai Ketu (เกตุ)
 *   using exact Mahayuga sidereal mean motions + single-term Manda equation of center.
 *
 * SCIENTIFIC INTEGRITY NOTE:
 * Following the Phase 2 accuracy audit, approximated Mars/Mercury/Jupiter/Venus/Saturn
 * mean-only terms were intentionally omitted from Suriyayatra output because classical
 * geocentric positions for those 5 planets require verified Sīghra (ศีฆรผล) tables and
 * Thai almanac epoch constants (without Sīghra, Mars/Venus can deviate by 40°+).
 * Outer planets (Uranus/Neptune/Pluto) are not part of classical Suriyayatra.
 */

import { PLANETS_META, PLANET_SETS } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { normalizeAngle360, normalizeAngleDiff, toDms } from "./time";
import type { CalculationConfig, PlanetCode, PlanetPosition, ResolvedDateTime } from "./types";

export const KALI_YUGA_EPOCH_JD = 588465.5;
export const CHULA_SAKARAT_EPOCH_JD = 1954168.050762;
export const MAHAYUGA_CIVIL_DAYS = 1_577_917_828;
const DEG_TO_RAD = Math.PI / 180;

interface ClassicalElements {
  /** Exact sidereal revolutions per Mahayuga (4,320,000 solar years / 1,577,917,828 days) */
  revPerMahayuga: number;
  /** Epoch mean sidereal longitude (degrees) at Kali Yuga JD 588465.5 */
  kaliEpochLon: number;
  /** Classical apogee / manda-ucca longitude (degrees) */
  apogee: number;
  /** Manda max equation of center (degrees) */
  mandaAmp: number;
  retrograde?: boolean;
}

const ELEMENTS: Partial<Record<PlanetCode, ClassicalElements>> = {
  // Exact Surya Siddhanta revolutions per Mahayuga
  sun: { revPerMahayuga: 4_320_000, kaliEpochLon: 0.0, apogee: 77.283, mandaAmp: 2.183 },
  moon: { revPerMahayuga: 57_753_336, kaliEpochLon: 0.0, apogee: 120.0, mandaAmp: 5.028 },
  rahu: { revPerMahayuga: 232_238, kaliEpochLon: 180.0, apogee: 0, mandaAmp: 0, retrograde: true },
  // Classical Thai Ketu (524 rev / 800 yr = 2,829,600 rev / 4,320,000 yr, retrograde)
  ketu: { revPerMahayuga: 2_829_600, kaliEpochLon: 0.0, apogee: 0, mandaAmp: 0, retrograde: true },
};

/** Computes Chula Sakarat year (จ.ศ.) and Harakhun (หรคุณ) from JD (UT) */
export function getChulaSakaratInfo(jdUt: number, gregorianYear: number) {
  return {
    chula_sakarat: gregorianYear - 638,
    harakhun: Math.floor(jdUt - CHULA_SAKARAT_EPOCH_JD),
    kali_ahargana: jdUt - KALI_YUGA_EPOCH_JD,
  };
}

function computeSuriyayatraLon(code: PlanetCode, jdUt: number): number | null {
  const el = ELEMENTS[code];
  if (!el) return null;
  const ahargana = jdUt - KALI_YUGA_EPOCH_JD;
  const dir = el.retrograde ? -1 : 1;
  const mean = normalizeAngle360(
    el.kaliEpochLon + dir * ((ahargana * el.revPerMahayuga * 360) / MAHAYUGA_CIVIL_DAYS)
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
      if (lonSid === null) return null;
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
          "Surya Siddhanta Mahayuga mean + manda (UNVERIFIED vs MyHora; Mars/Mercury/Jupiter/Venus/Saturn Sīghra tables NOT IMPLEMENTED)",
      };
    })
    .filter((p): p is PlanetPosition => p !== null);
}
