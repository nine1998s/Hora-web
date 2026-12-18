import { PLANETS_META, ZODIAC_SIGNS_META } from "./constants";
import { getNakshatraInfo } from "./divisional";
import { normalizeAngleDiff } from "./time";
import type {
  AspectRecord,
  DashaPeriod,
  PlanetCode,
  PlanetPosition,
  TaksaResult,
  TaksaSlot,
  TriWaiPeriod,
} from "./types";

const TAKSA_ROLES = [
  { th: "บริวาร", en: "Boriwan (Retinue/Self)" },
  { th: "อายุ", en: "Ayu (Longevity/Health)" },
  { th: "เดช", en: "Det (Power/Authority)" },
  { th: "ศรี", en: "Si (Auspiciousness/Wealth)" },
  { th: "มูละ", en: "Mula (Foundation/Assets)" },
  { th: "อุตสาหะ", en: "Utsaha (Effort/Work)" },
  { th: "มนตรี", en: "Montri (Supporters/Mentors)" },
  { th: "กาลกิณี", en: "Kalakini (Inauspicious)" },
] as const;

/** Classical clockwise Taksa ring order: ๑ -> ๒ -> ๓ -> ๔ -> ๗ -> ๕ -> ๘ -> ๖ */
const TAKSA_RING: PlanetCode[] = ["sun", "moon", "mars", "mercury", "saturn", "jupiter", "rahu", "venus"];

const TAKSA_DAY_LABELS: Record<number, { th: string; en: string; planet: PlanetCode }> = {
  0: { th: "วันอาทิตย์ (๑)", en: "Sunday (Sun)", planet: "sun" },
  1: { th: "วันจันทร์ (๒)", en: "Monday (Moon)", planet: "moon" },
  2: { th: "วันอังคาร (๓)", en: "Tuesday (Mars)", planet: "mars" },
  3: { th: "วันพุธกลางวัน (๔)", en: "Wednesday Day (Mercury)", planet: "mercury" },
  4: { th: "วันพฤหัสบดี (๕)", en: "Thursday (Jupiter)", planet: "jupiter" },
  5: { th: "วันศุกร์ (๖)", en: "Friday (Venus)", planet: "venus" },
  6: { th: "วันเสาร์ (๗)", en: "Saturday (Saturn)", planet: "saturn" },
  7: { th: "วันพุธกลางคืน (๘)", en: "Wednesday Night (Rahu)", planet: "rahu" },
};

function buildTaksaSlots(startPlanet: PlanetCode, birthPlanet: PlanetCode): TaksaSlot[] {
  const startIdx = TAKSA_RING.indexOf(startPlanet);
  return TAKSA_ROLES.map((role, offset) => {
    const code = TAKSA_RING[(startIdx + offset) % 8];
    const meta = PLANETS_META[code];
    return {
      role_th: role.th,
      role_en: role.en,
      planet_code: code,
      thai_numeral: meta.thai_numeral,
      planet_name_th: meta.name_th,
      is_birth_day: code === birthPlanet,
    };
  });
}

/** ทักษาเดิม + มหาทักษาจร (นับปีเกิดเป็น 1 ย่างเข้า) */
export function computeTaksa(taksaDayIndex: number, ageYears?: number): TaksaResult {
  const day = TAKSA_DAY_LABELS[taksaDayIndex] ?? TAKSA_DAY_LABELS[0];
  const slots = buildTaksaSlots(day.planet, day.planet);

  if (ageYears === undefined || ageYears < 0) {
    return {
      day_label_th: day.th,
      day_label_en: day.en,
      birth_planet: day.planet,
      slots,
    };
  }

  // Standard Thai Maha-Taksa counting (อายุย่าง): birth year = 1 (0 years completed -> index 0)
  const completedYears = Math.max(0, Math.floor(ageYears));
  const startIdx = TAKSA_RING.indexOf(day.planet);
  const currentPlanet = TAKSA_RING[(startIdx + completedYears) % 8];
  const mahaSlots = buildTaksaSlots(currentPlanet, day.planet);

  return {
    day_label_th: day.th,
    day_label_en: day.en,
    birth_planet: day.planet,
    slots,
    maha_taksa_age: completedYears + 1,
    maha_taksa_ruler: mahaSlots[0],
    maha_taksa_slots: mahaSlots,
  };
}

/**
 * ตรีวัย (Tri-Wai — 3 life stages ruled by trine houses from Ascendant:
 * ปฐมวัย 1–25: ตนุ (House 1), มัชฌิมวัย 26–50: ปุตตะ (House 5), ปัจฉิมวัย 51+: ศุภะ (House 9)).
 */
export function computeTriWai(ascSignIndex: number, ageYears: number): TriWaiPeriod[] {
  const age = Math.max(0, ageYears);
  const defs = [
    { stage: "first" as const, th: "ปฐมวัย", en: "Early Life", range: "0–25 ปี", offset: 0, active: age <= 25 },
    { stage: "second" as const, th: "มัชฌิมวัย", en: "Middle Life", range: "26–50 ปี", offset: 4, active: age > 25 && age <= 50 },
    { stage: "third" as const, th: "ปัจฉิมวัย", en: "Later Life", range: "51 ปีขึ้นไป", offset: 8, active: age > 50 },
  ];
  return defs.map((d) => {
    const sign_index = (ascSignIndex + d.offset) % 12;
    const planet_code = ZODIAC_SIGNS_META[sign_index].ruler;
    const meta = PLANETS_META[planet_code];
    return {
      stage: d.stage,
      label_th: d.th,
      label_en: d.en,
      age_range: d.range,
      planet_code,
      thai_numeral: meta.thai_numeral,
      planet_name_th: meta.name_th,
      sign_index,
      is_current: d.active,
    };
  });
}

const VIMSHOTTARI_ORDER: Array<{ lord: PlanetCode; years: number }> = [
  { lord: "ketu", years: 7 },
  { lord: "venus", years: 20 },
  { lord: "sun", years: 6 },
  { lord: "moon", years: 10 },
  { lord: "mars", years: 7 },
  { lord: "rahu", years: 18 },
  { lord: "jupiter", years: 16 },
  { lord: "saturn", years: 19 },
  { lord: "mercury", years: 17 },
];

const MS_PER_TROPICAL_YEAR = 365.2425 * 86400 * 1000;

/** วิมโสตรีทศา (Vimshottari Dasha — 120-year exact cycle from sidereal Moon nakshatra) */
export function computeVimshottariDasha(
  moonSiderealLon: number,
  birthUtc: Date,
  asOfUtc: Date
) {
  const nak = getNakshatraInfo(moonSiderealLon);
  const startIdx = VIMSHOTTARI_ORDER.findIndex((d) => d.lord === nak.lord);
  const firstDef = VIMSHOTTARI_ORDER[startIdx];
  const balanceFraction = 1 - nak.fraction_elapsed;
  const balanceYears = firstDef.years * balanceFraction;

  const periods: DashaPeriod[] = [];
  let cursorMs = birthUtc.getTime();
  const asOfMs = asOfUtc.getTime();

  for (let i = 0; i < 9; i++) {
    const def = VIMSHOTTARI_ORDER[(startIdx + i) % 9];
    const durYears = i === 0 ? balanceYears : def.years;
    const endMs = cursorMs + durYears * MS_PER_TROPICAL_YEAR;
    const meta = PLANETS_META[def.lord];
    periods.push({
      lord: def.lord,
      thai_numeral: meta.thai_numeral,
      lord_th: meta.name_th,
      lord_en: meta.name_en,
      years: Number(durYears.toFixed(4)),
      start_iso: new Date(cursorMs).toISOString(),
      end_iso: new Date(endMs).toISOString(),
      is_current: asOfMs >= cursorMs && asOfMs < endMs,
    });
    cursorMs = endMs;
  }

  const currentMaha = periods.find((p) => p.is_current) ?? periods[0] ?? null;
  const current_antardashas: DashaPeriod[] = [];
  if (currentMaha) {
    const mahaIdx = VIMSHOTTARI_ORDER.findIndex((d) => d.lord === currentMaha.lord);
    const fullMahaYears = VIMSHOTTARI_ORDER[mahaIdx].years;
    const fullStartMs =
      currentMaha === periods[0]
        ? birthUtc.getTime() - (fullMahaYears - balanceYears) * MS_PER_TROPICAL_YEAR
        : new Date(currentMaha.start_iso).getTime();
    let subCursor = fullStartMs;
    for (let j = 0; j < 9; j++) {
      const subDef = VIMSHOTTARI_ORDER[(mahaIdx + j) % 9];
      const subYears = (fullMahaYears * subDef.years) / 120;
      const subEnd = subCursor + subYears * MS_PER_TROPICAL_YEAR;
      const meta = PLANETS_META[subDef.lord];
      if (subEnd > birthUtc.getTime()) {
        current_antardashas.push({
          lord: subDef.lord,
          thai_numeral: meta.thai_numeral,
          lord_th: meta.name_th,
          lord_en: meta.name_en,
          years: Number(subYears.toFixed(4)),
          start_iso: new Date(Math.max(subCursor, birthUtc.getTime())).toISOString(),
          end_iso: new Date(subEnd).toISOString(),
          is_current: asOfMs >= subCursor && asOfMs < subEnd,
        });
      }
      subCursor = subEnd;
    }
  }

  return {
    moon_nakshatra_th: nak.nakshatra_th,
    balance_years: Number(balanceYears.toFixed(4)),
    periods,
    current_mahadasha: currentMaha,
    current_antardashas,
  };
}

const ASPECT_DEFS: Array<{
  type: AspectRecord["type"];
  th: string;
  en: string;
  angle: number;
  orb: number;
}> = [
  { type: "conjunction", th: "กุม (0°)", en: "Conjunction", angle: 0, orb: 8 },
  { type: "opposition", th: "เล็ง (180°)", en: "Opposition", angle: 180, orb: 8 },
  { type: "trine", th: "ตรีโกณ (120°)", en: "Trine", angle: 120, orb: 6 },
  { type: "square", th: "เกณฑ์/จตุโกณ (90°)", en: "Square", angle: 90, orb: 6 },
  { type: "sextile", th: "โยค/ฉัฏฐโกณ (60°)", en: "Sextile", angle: 60, orb: 5 },
];

export function computeAspects(listA: PlanetPosition[], listB?: PlanetPosition[]): AspectRecord[] {
  const results: AspectRecord[] = [];
  const sameList = !listB;
  const targets = listB ?? listA;

  for (let i = 0; i < listA.length; i++) {
    const startJ = sameList ? i + 1 : 0;
    for (let j = startJ; j < targets.length; j++) {
      const a = listA[i];
      const b = targets[j];
      const actual = Math.abs(normalizeAngleDiff(a.longitude - b.longitude));
      for (const def of ASPECT_DEFS) {
        const orb = Math.abs(actual - def.angle);
        if (orb <= def.orb) {
          results.push({
            planet_a: a.code,
            planet_b: b.code,
            type: def.type,
            name_th: def.th,
            name_en: def.en,
            exact_angle: def.angle,
            actual_angle: Number(actual.toFixed(2)),
            orb: Number(orb.toFixed(2)),
          });
          break;
        }
      }
    }
  }
  return results.sort((x, y) => x.orb - y.orb);
}
