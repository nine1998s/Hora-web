import type { AyanamsaCode } from "./types";

export interface AyanamsaDefinition {
  code: AyanamsaCode;
  name_th: string;
  name_en: string;
  /** Value in degrees at J2000.0 (JD 2451545.0) */
  j2000Deg: number;
  /** General precession rate in arcseconds per Julian year */
  precessionArcsecPerYear: number;
  /** Quadratic precession term (arcsec / century^2) */
  quadArcsecPerCentury2: number;
  reference: string;
}

const J2000_JD = 2451545.0;

export const AYANAMSA_DEFS: Record<AyanamsaCode, AyanamsaDefinition> = {
  lahiri: {
    code: "lahiri",
    name_th: "ลาหิรี / จิตรปักษ์",
    name_en: "Lahiri / Chitrapaksha",
    // IAU Chitrapaksha: 23°51'11" at J2000.0 (matches 23°15'00" on 1956-03-21)
    j2000Deg: 23.8530556,
    precessionArcsecPerYear: 50.290966,
    quadArcsecPerCentury2: 1.11113,
    reference: "Indian Astronomical Ephemeris / Chitrapaksha (IAU precession)",
  },
  fagan_bradley: {
    code: "fagan_bradley",
    name_th: "ฟาแกน-แบรดลีย์",
    name_en: "Fagan-Bradley",
    j2000Deg: 24.7364,
    precessionArcsecPerYear: 50.290966,
    quadArcsecPerCentury2: 1.11113,
    reference: "Western sidereal Fagan-Bradley J2000 reference",
  },
  raman: {
    code: "raman",
    name_th: "รามณะ (B.V. Raman)",
    name_en: "B.V. Raman",
    j2000Deg: 22.4167,
    precessionArcsecPerYear: 50.290966,
    quadArcsecPerCentury2: 0,
    reference: "B.V. Raman J2000 reference",
  },
  krishnamurti: {
    code: "krishnamurti",
    name_th: "กฤษณะมูรติ (KP)",
    name_en: "Krishnamurti (KP)",
    j2000Deg: 23.7767,
    precessionArcsecPerYear: 50.290966,
    quadArcsecPerCentury2: 0,
    reference: "KP New Ayanamsa J2000 approximation",
  },
  tropical: {
    code: "tropical",
    name_th: "สายนะ (ไม่ตัดอายนางศะ)",
    name_en: "Tropical (0°)",
    j2000Deg: 0,
    precessionArcsecPerYear: 0,
    quadArcsecPerCentury2: 0,
    reference: "Tropical ecliptic of date (0° vernal equinox)",
  },
};

export function computeAyanamsaDeg(code: AyanamsaCode, jdTt: number): number {
  const def = AYANAMSA_DEFS[code];
  if (!def || code === "tropical") return 0;
  const yearsFromJ2000 = (jdTt - J2000_JD) / 365.25;
  const centuries = yearsFromJ2000 / 100;
  return (
    def.j2000Deg +
    (def.precessionArcsecPerYear * yearsFromJ2000) / 3600 +
    (def.quadArcsecPerCentury2 * centuries * centuries) / 3600
  );
}
