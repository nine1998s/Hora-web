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
 * Verified for northern hemisphere: at RAMC = 0° (vernal equinox on MC), Ascendant ≈ 90° (Cancer).
 * At RAMC = 270° (24h vernal sunrise), Ascendant ≈ 0° (Aries).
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
 * Standard Thai Anto-nati (อันโตนาทีสามัญ — sunrise-based unequal sign rising durations):
 * Finds the most recent sunrise prior to birth time via astronomy-engine, takes the Sun's
 * sidereal longitude at sunrise as the starting ascendant, and advances through the 12 signs
 * using the classical Thai Anto-nati table (96–144 min/sign, summing to 1,440 min).
 */
function computeThaiAntonatiSidereal(
  resolved: ResolvedDateTime,
  latitude: number,
  longitude: number,
  ayanamsaDeg: number
): { lonSid: number; sunriseIso: string | null } {
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  // Search backwards up to 1.2 days for the most recent sunrise before birth
  const sunrise = Astronomy.SearchRiseSet(
    Astronomy.Body.Sun,
    observer,
    +1,
    resolved.utc_date,
    -1.2
  );
  if (!sunrise) {
    const sunNow = Astronomy.SunPosition(resolved.utc_date);
    return { lonSid: normalizeAngle360(sunNow.elon - ayanamsaDeg), sunriseIso: null };
  }
  const sunAtRise = Astronomy.SunPosition(sunrise.date);
  const startLon = normalizeAngle360(sunAtRise.elon - ayanamsaDeg);
  let elapsedMin = (resolved.utc_date.getTime() - sunrise.date.getTime()) / 60000;
  elapsedMin = ((elapsedMin % 1440) + 1440) % 1440;

  let signIdx = Math.floor(startLon / 30) % 12;
  const fracInSign = (startLon % 30) / 30;
  const firstRemMin = (1 - fracInSign) * ZODIAC_SIGNS_META[signIdx].antonati_min;

  if (elapsedMin <= firstRemMin) {
    const addedDeg = (elapsedMin / ZODIAC_SIGNS_META[signIdx].antonati_min) * 30;
    return { lonSid: normalizeAngle360(startLon + addedDeg), sunriseIso: sunrise.date.toISOString() };
  }

  elapsedMin -= firstRemMin;
  signIdx = (signIdx + 1) % 12;
  for (let i = 0; i < 12; i++) {
    const dur = ZODIAC_SIGNS_META[signIdx].antonati_min;
    if (elapsedMin <= dur) {
      const deg = (elapsedMin / dur) * 30;
      return { lonSid: normalizeAngle360(signIdx * 30 + deg), sunriseIso: sunrise.date.toISOString() };
    }
    elapsedMin -= dur;
    signIdx = (signIdx + 1) % 12;
  }
  return { lonSid: startLon, sunriseIso: sunrise.date.toISOString() };
}

export function computeAscendant(
  resolved: ResolvedDateTime,
  latitude: number,
  longitude: number,
  method: AscendantMethodCode,
  ayanamsaCode: AyanamsaCode
): AscendantResult {
  const ayanamsaDeg = computeAyanamsaDeg(ayanamsaCode, resolved.jd_tt);
  const obliquity = meanObliquityDeg(resolved.jd_tt);

  let lonTrop: number;
  let lonSid: number;
  let primaryLon: number;
  let note: string;
  let sunriseIso: string | null | undefined;

  if (method === "thai_antonati_standard") {
    const res = computeThaiAntonatiSidereal(resolved, latitude, longitude, ayanamsaDeg);
    lonSid = res.lonSid;
    lonTrop = normalizeAngle360(lonSid + ayanamsaDeg);
    primaryLon = ayanamsaCode === "tropical" ? lonTrop : lonSid;
    sunriseIso = res.sunriseIso;
    note = "อันโตนาทีสามัญ (อ้างอิงเวลาอาทิตย์อุทัยจริงจาก astronomy-engine + ตาราง 96–144 นาที/ราศี)";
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
    sunrise_local_iso: sunriseIso,
    validation_status: "UNVERIFIED",
  };
}
