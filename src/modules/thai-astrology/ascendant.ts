import * as Astronomy from "astronomy-engine";
import { ZODIAC_SIGNS_META } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { meanObliquityDeg, normalizeAngle360, toDms } from "./time";
import type { AscendantMethodCode, AscendantResult, AyanamsaCode, ResolvedDateTime } from "./types";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Exact spherical astronomy Ascendant (Tropical Ecliptic Longitude [0, 360)):
 * RAMC = LMST = GMST + East Longitude.
 * Eastern horizon intersects ecliptic at:
 *   λ_asc = atan2(cos(RAMC), -(sin(RAMC)*cos(ε) + tan(φ)*sin(ε)))
 */
export function computeAstronomicalAscendantTropical(
  gmstDeg: number,
  latitudeDeg: number,
  longitudeDeg: number,
  obliquityDeg: number
): number {
  const ramc = normalizeAngle360(gmstDeg + longitudeDeg) * DEG_TO_RAD;
  const eps = obliquityDeg * DEG_TO_RAD;
  const phi = Math.max(-66.0, Math.min(66.0, latitudeDeg)) * DEG_TO_RAD;
  const y = Math.cos(ramc);
  const x = -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  return normalizeAngle360(Math.atan2(y, x) * RAD_TO_DEG);
}

/**
 * MyHora Method 4 — อันโตนาทีสามัญ อาทิตย์อุทัย 06:00น. ปรับเวลาท้องถิ่น (LMT):
 * - Standard meridian = (utcOffsetMinutes / 60) * 15 (105°E for Thailand UTC+7).
 * - correctionMinutes = (longitude - stdMeridian) * 4.
 * - localMeanTime = birthTimeMinutes + correctionMinutes (handles pre-06:00 & midnight wrap).
 * - Fixed sunrise = 06:00 (360 min); starts from Sun's sidereal longitude and walks
 *   the 12 signs using the Anthonathi Saman table (120, 96, 72, 120, 144, 168, 168, 144, 120, 72, 96, 120).
 */
export function computeAnthonathiFixed06Lmt(params: {
  birthTimeMinutes: number;
  longitudeDeg: number;
  utcOffsetMinutes: number;
  sunSiderealLon: number;
}): {
  lonSid: number;
  lmtCorrectionMinutes: number;
  lmtTimeStr: string;
  elapsedMinutes: number;
} {
  const stdMeridian = (params.utcOffsetMinutes / 60) * 15;
  const lmtCorrectionMinutes = (params.longitudeDeg - stdMeridian) * 4;
  const lmtMinutes = (((params.birthTimeMinutes + lmtCorrectionMinutes) % 1440) + 1440) % 1440;
  const lmtTotalSec = Math.round(lmtMinutes * 60) % 86400;
  const lh = Math.floor(lmtTotalSec / 3600);
  const lm = Math.floor((lmtTotalSec % 3600) / 60);
  const ls = lmtTotalSec % 60;
  const lmtTimeStr = `${String(lh).padStart(2, "0")}:${String(lm).padStart(2, "0")}:${String(ls).padStart(2, "0")}`;

  // Fixed sunrise at 06:00 (360 min); pre-06:00 wraps cleanly into previous astrological day
  const elapsedMinutes = (((lmtMinutes - 360) % 1440) + 1440) % 1440;
  const startLon = normalizeAngle360(params.sunSiderealLon);
  let signIdx = Math.floor(startLon / 30) % 12;
  const degInSign = startLon - signIdx * 30;
  const firstRemMin = ((30 - degInSign) * ZODIAC_SIGNS_META[signIdx].antonati_min) / 30;

  if (elapsedMinutes <= firstRemMin) {
    const addedDeg = (elapsedMinutes * 30) / ZODIAC_SIGNS_META[signIdx].antonati_min;
    return {
      lonSid: normalizeAngle360(startLon + addedDeg),
      lmtCorrectionMinutes: Number(lmtCorrectionMinutes.toFixed(2)),
      lmtTimeStr,
      elapsedMinutes,
    };
  }

  let rem = elapsedMinutes - firstRemMin;
  signIdx = (signIdx + 1) % 12;
  for (let i = 0; i < 12; i++) {
    const dur = ZODIAC_SIGNS_META[signIdx].antonati_min;
    if (rem <= dur) {
      const deg = (rem * 30) / dur;
      return {
        lonSid: normalizeAngle360(signIdx * 30 + deg),
        lmtCorrectionMinutes: Number(lmtCorrectionMinutes.toFixed(2)),
        lmtTimeStr,
        elapsedMinutes,
      };
    }
    rem -= dur;
    signIdx = (signIdx + 1) % 12;
  }

  return {
    lonSid: startLon,
    lmtCorrectionMinutes: Number(lmtCorrectionMinutes.toFixed(2)),
    lmtTimeStr,
    elapsedMinutes,
  };
}

export function computeAscendant(
  resolved: ResolvedDateTime,
  latitude: number,
  longitude: number,
  method: AscendantMethodCode,
  ayanamsaCode: AyanamsaCode,
  sunSiderealOverride?: number
): AscendantResult {
  const ayanamsaDeg = computeAyanamsaDeg(ayanamsaCode, resolved.jd_tt);
  const obliquity = meanObliquityDeg(resolved.jd_tt);

  let lonTrop: number;
  let lonSid: number;
  let primaryLon: number;
  let note: string;
  let lmtTimeStr: string | undefined;
  let lmtCorrectionMinutes: number | undefined;

  if (method === "thai_antonati_standard") {
    const [hh, mm, ss] = resolved.original_time_str.split(":").map(Number);
    const birthTimeMinutes = hh * 60 + mm + ss / 60;
    const sunSid =
      sunSiderealOverride !== undefined
        ? sunSiderealOverride
        : normalizeAngle360(Astronomy.SunPosition(resolved.utc_date).elon - ayanamsaDeg);

    const res = computeAnthonathiFixed06Lmt({
      birthTimeMinutes,
      longitudeDeg: longitude,
      utcOffsetMinutes: resolved.utc_offset_minutes,
      sunSiderealLon: sunSid,
    });
    lonSid = res.lonSid;
    lonTrop = normalizeAngle360(lonSid + ayanamsaDeg);
    primaryLon = ayanamsaCode === "tropical" ? lonTrop : lonSid;
    lmtTimeStr = res.lmtTimeStr;
    lmtCorrectionMinutes = res.lmtCorrectionMinutes;
    note = `อันโตนาทีสามัญ อาทิตย์อุทัย 06:00 น. ปรับเวลาท้องถิ่น (LMT ${res.lmtTimeStr}, Δ ${res.lmtCorrectionMinutes > 0 ? "+" : ""}${res.lmtCorrectionMinutes} นาที)`;
  } else if (method === "astronomical_tropical") {
    lonTrop = computeAstronomicalAscendantTropical(resolved.gmst_deg, latitude, longitude, obliquity);
    lonSid = normalizeAngle360(lonTrop - ayanamsaDeg);
    primaryLon = lonTrop;
    note = "Spherical astronomical Ascendant (Tropical ecliptic of date, GMST + East Longitude)";
  } else {
    lonTrop = computeAstronomicalAscendantTropical(resolved.gmst_deg, latitude, longitude, obliquity);
    lonSid = normalizeAngle360(lonTrop - ayanamsaDeg);
    primaryLon = ayanamsaCode === "tropical" ? lonTrop : lonSid;
    note = "Spherical astronomical Ascendant minus selected Ayanamsa (Sidereal / นิรายนะดาราศาสตร์)";
  }

  const sign_index = Math.floor(primaryLon / 30) % 12;
  const degree_in_sign = primaryLon - sign_index * 30;
  const nak = getNakshatraInfo(lonSid);

  return {
    method,
    convention_note: note,
    longitude_tropical: lonTrop,
    longitude_sidereal: lonSid,
    longitude: primaryLon,
    sign_index,
    degree_in_sign,
    dms: toDms(degree_in_sign),
    nakshatra_index: nak.nakshatra_index,
    nakshatra_th: nak.nakshatra_th,
    roek_th: nak.roek_th,
    pada: nak.pada,
    navamsa_sign: getNavamsaSign(primaryLon),
    drekkana_sign: getDrekkanaSign(primaryLon),
    dasamsa_sign: getDasamsaSign(primaryLon),
    lmt_time_str: lmtTimeStr,
    lmt_correction_minutes: lmtCorrectionMinutes,
    validation_status: "UNVERIFIED",
  };
}
