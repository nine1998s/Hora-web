import * as Astronomy from "astronomy-engine";
import { PLANETS_META, PLANET_SETS } from "./constants";
import { computeAyanamsaDeg } from "./ayanamsa";
import { getDasamsaSign, getDrekkanaSign, getNakshatraInfo, getNavamsaSign } from "./divisional";
import { normalizeAngle360, normalizeAngleDiff, toDms } from "./time";
import type { CalculationConfig, PlanetCode, PlanetPosition, ResolvedDateTime } from "./types";

const RAD_TO_DEG = 180 / Math.PI;
const J2000_JD = 2451545.0;

const ASTRO_BODY_MAP: Partial<Record<PlanetCode, Astronomy.Body>> = {
  mercury: Astronomy.Body.Mercury,
  venus: Astronomy.Body.Venus,
  mars: Astronomy.Body.Mars,
  jupiter: Astronomy.Body.Jupiter,
  saturn: Astronomy.Body.Saturn,
  uranus: Astronomy.Body.Uranus,
  neptune: Astronomy.Body.Neptune,
  pluto: Astronomy.Body.Pluto,
};

/**
 * Computes Mean Ascending Lunar Node (Rahu ๘) in tropical ecliptic longitude [0, 360)
 * using Jean Meeus, Astronomical Algorithms (2nd ed.), Chapter 47.
 */
export function computeMeanNorthNodeTropical(jdTt: number): number {
  const T = (jdTt - J2000_JD) / 36525.0;
  const omega =
    125.04452 -
    1934.1362608 * T +
    0.0020708 * T * T +
    (T * T * T) / 450000.0;
  return normalizeAngle360(omega);
}

/**
 * Approximate True Ascending Lunar Node (Meeus Ch. 47 periodic perturbation terms).
 */
export function computeTrueNorthNodeTropical(jdTt: number): number {
  const T = (jdTt - J2000_JD) / 36525.0;
  const mean = computeMeanNorthNodeTropical(jdTt);
  const toRad = Math.PI / 180;
  const D = (297.85036 + 445267.11148 * T) * toRad;
  const M = (357.52772 + 35999.05034 * T) * toRad;
  const Mp = (134.96298 + 477198.867398 * T) * toRad;
  const F = (93.27191 + 483202.017538 * T) * toRad;
  const corr =
    -1.4979 * Math.sin(2 * (D - F)) -
    0.15 * Math.sin(M) -
    0.1226 * Math.sin(2 * D) +
    0.1176 * Math.sin(2 * F) -
    0.0801 * Math.sin(2 * (Mp - F));
  return normalizeAngle360(mean + corr);
}

/**
 * Classical Thai Ketu (เกตุไทย — เกรียงไกร/สุริยยาตร์ mean retrograde motion):
 * Moves retrograde at ~1° per 1.5476 days (1 full 360° cycle in 679.23 days? No:
 * classical Thai Ketu 557.14 days/cycle = -360/557.14 ≈ -0.64615°/day, anchored to
 * Chulasakarat epoch JD 1954168.050762 -> sidereal 0° + offset).
 * Clearly flagged as a documented classical convention (unverified against MyHora).
 */
export function computeThaiKetuSidereal(jdUt: number): number {
  // Classical Thai Suriyayatra Ketu cycle: 800 years = 524 revolutions (≈ 557.25 days/rev)
  const CS_EPOCH_JD = 1954168.050762;
  const ahargana = jdUt - CS_EPOCH_JD;
  const degPerDay = (524 * 360) / 292207; // -0.645569°/day (retrograde)
  return normalizeAngle360(-ahargana * degPerDay);
}

function getGeocentricEclipticOfDate(
  code: PlanetCode,
  utcDate: Date,
  jdTt: number,
  nodeMode: "mean" | "true"
): { lon: number; lat: number | null; dist: number | null } {
  if (code === "sun") {
    const pos = Astronomy.SunPosition(utcDate);
    return { lon: normalizeAngle360(pos.elon), lat: pos.elat, dist: pos.vec.Length() };
  }
  if (code === "moon") {
    const pos = Astronomy.EclipticGeoMoon(utcDate);
    return { lon: normalizeAngle360(pos.lon), lat: pos.lat, dist: pos.dist };
  }
  if (code === "rahu") {
    const lon =
      nodeMode === "true"
        ? computeTrueNorthNodeTropical(jdTt)
        : computeMeanNorthNodeTropical(jdTt);
    return { lon, lat: 0, dist: null };
  }
  if (code === "ketu") {
    // South node default; Thai Ketu is handled explicitly in getPlanetaryPositions
    const rahu =
      nodeMode === "true"
        ? computeTrueNorthNodeTropical(jdTt)
        : computeMeanNorthNodeTropical(jdTt);
    return { lon: normalizeAngle360(rahu + 180), lat: 0, dist: null };
  }

  const body = ASTRO_BODY_MAP[code];
  if (!body) {
    throw new Error(`Unsupported planet code: ${code}`);
  }
  const time = Astronomy.MakeTime(utcDate);
  // Apparent geocentric equatorial vector (aberration-corrected, J2000)
  const geoEqj = Astronomy.GeoVector(body, time, true);
  // Rotate from EQJ (J2000 equator) to ECT (true ecliptic of date)
  const rot = Astronomy.Rotation_EQJ_ECT(time);
  const ect = Astronomy.RotateVector(rot, geoEqj);
  const dist = ect.Length();
  const lon = normalizeAngle360(Math.atan2(ect.y, ect.x) * RAD_TO_DEG);
  const lat = Math.asin(Math.max(-1, Math.min(1, ect.z / Math.max(1e-12, dist)))) * RAD_TO_DEG;
  return { lon, lat, dist };
}

/**
 * Normalized astronomical interface:
 * Computes apparent geocentric ecliptic-of-date planetary positions via astronomy-engine (MIT)
 * and converts to sidereal using the requested Ayanamsa.
 */
export function getPlanetaryPositions(
  resolved: ResolvedDateTime,
  config: CalculationConfig,
  ascSignIndex: number
): PlanetPosition[] {
  const ayanamsa = computeAyanamsaDeg(config.ayanamsa, resolved.jd_tt);
  const codes = PLANET_SETS[config.planet_set];
  const dtHours = 6;
  const dtDays = dtHours / 24;
  const beforeDate = new Date(resolved.utc_date.getTime() - dtHours * 3600 * 1000);
  const afterDate = new Date(resolved.utc_date.getTime() + dtHours * 3600 * 1000);
  const beforeJdTt = resolved.jd_tt - dtDays;
  const afterJdTt = resolved.jd_tt + dtDays;

  return codes.map((code) => {
    const meta = PLANETS_META[code];
    let lonTrop: number;
    let lonSid: number;
    let lat: number | null;
    let dist: number | null;
    let speed: number;
    let note: string | undefined;

    if (code === "ketu" && config.ketu_mode === "thai_ketu") {
      lonSid = computeThaiKetuSidereal(resolved.jd_ut);
      lonTrop = normalizeAngle360(lonSid + ayanamsa);
      lat = 0;
      dist = null;
      speed = -((524 * 360) / 292207);
      note = "เกตุไทย (mean retrograde cycle 524 rev / 800 yr, unverified vs MyHora)";
    } else {
      const cur = getGeocentricEclipticOfDate(code, resolved.utc_date, resolved.jd_tt, config.node_mode);
      const prev = getGeocentricEclipticOfDate(code, beforeDate, beforeJdTt, config.node_mode);
      const next = getGeocentricEclipticOfDate(code, afterDate, afterJdTt, config.node_mode);
      lonTrop = cur.lon;
      lonSid = normalizeAngle360(cur.lon - ayanamsa);
      lat = cur.lat;
      dist = cur.dist;
      speed = normalizeAngleDiff(next.lon - prev.lon) / (2 * dtDays);
      if (code === "rahu") {
        note = config.node_mode === "true" ? "True Lunar North Node (Meeus)" : "Mean Lunar North Node (Meeus)";
      } else if (code === "ketu") {
        note = "South Lunar Node (Rahu + 180°)";
      }
    }

    const primaryLon = config.ayanamsa === "tropical" ? lonTrop : lonSid;
    const sign_index = Math.floor(primaryLon / 30) % 12;
    const degree_in_sign = primaryLon - sign_index * 30;
    const nak = getNakshatraInfo(lonSid);
    const house_number = ((sign_index - ascSignIndex + 12) % 12) + 1;

    return {
      code,
      thai_numeral: meta.thai_numeral,
      symbol: meta.symbol,
      name_th: meta.name_th,
      name_en: meta.name_en,
      longitude_tropical: lonTrop,
      longitude_sidereal: lonSid,
      longitude: primaryLon,
      latitude: lat,
      distance_au: dist,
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
      navamsa_sign: getNavamsaSign(primaryLon),
      drekkana_sign: getDrekkanaSign(primaryLon),
      dasamsa_sign: getDasamsaSign(primaryLon),
      calculation_note: note,
    };
  });
}
