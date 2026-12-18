import { HOUSES_META } from "./constants";
import { meanObliquityDeg, normalizeAngle360 } from "./time";
import type { HouseCusp, HouseSystemCode, ResolvedDateTime } from "./types";

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/** Midheaven (MC) tropical longitude from RAMC and obliquity */
function computeMcTropical(gmstDeg: number, longitudeDeg: number, obliquityDeg: number): number {
  const ramc = normalizeAngle360(gmstDeg + longitudeDeg) * DEG_TO_RAD;
  const eps = obliquityDeg * DEG_TO_RAD;
  return normalizeAngle360(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * RAD_TO_DEG);
}

function spanForward(from: number, to: number): number {
  return normalizeAngle360(to - from);
}

export function computeHouses(
  ascLongitude: number,
  system: HouseSystemCode,
  resolved: ResolvedDateTime,
  longitudeDeg: number,
  ayanamsaDeg: number
): HouseCusp[] {
  const asc = normalizeAngle360(ascLongitude);
  const ascSign = Math.floor(asc / 30) % 12;

  if (system === "whole_sign") {
    return HOUSES_META.map((m, i) => {
      const sign_index = (ascSign + i) % 12;
      const cusp = sign_index * 30;
      return {
        house_number: m.number,
        cusp_longitude: cusp,
        midpoint_longitude: normalizeAngle360(cusp + 15),
        sign_index,
        degree_in_sign: 0,
        name_th: m.th,
        name_en: m.en,
      };
    });
  }

  if (system === "equal") {
    return HOUSES_META.map((m, i) => {
      const cusp = normalizeAngle360(asc + i * 30);
      const sign_index = Math.floor(cusp / 30) % 12;
      return {
        house_number: m.number,
        cusp_longitude: cusp,
        midpoint_longitude: normalizeAngle360(cusp + 15),
        sign_index,
        degree_in_sign: cusp - sign_index * 30,
        name_th: m.th,
        name_en: m.en,
      };
    });
  }

  // Sripati Bhava (Porphyry midpoints + sandhi boundaries)
  const obl = meanObliquityDeg(resolved.jd_tt);
  const mc = normalizeAngle360(computeMcTropical(resolved.gmst_deg, longitudeDeg, obl) - ayanamsaDeg);
  const ic = normalizeAngle360(mc + 180);
  const dsc = normalizeAngle360(asc + 180);

  const q1 = spanForward(asc, ic) / 3;
  const q2 = spanForward(ic, dsc) / 3;
  const q3 = spanForward(dsc, mc) / 3;
  const q4 = spanForward(mc, asc) / 3;

  const midpoints = [
    asc,
    normalizeAngle360(asc + q1),
    normalizeAngle360(asc + 2 * q1),
    ic,
    normalizeAngle360(ic + q2),
    normalizeAngle360(ic + 2 * q2),
    dsc,
    normalizeAngle360(dsc + q3),
    normalizeAngle360(dsc + 2 * q3),
    mc,
    normalizeAngle360(mc + q4),
    normalizeAngle360(mc + 2 * q4),
  ];

  return HOUSES_META.map((m, i) => {
    const prevMid = midpoints[(i + 11) % 12];
    const curMid = midpoints[i];
    const cusp = normalizeAngle360(prevMid + spanForward(prevMid, curMid) / 2);
    const sign_index = Math.floor(curMid / 30) % 12;
    return {
      house_number: m.number,
      cusp_longitude: cusp,
      midpoint_longitude: curMid,
      sign_index,
      degree_in_sign: curMid - sign_index * 30,
      name_th: m.th,
      name_en: m.en,
    };
  });
}
