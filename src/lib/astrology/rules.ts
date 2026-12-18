import type {
  BirthInput,
  ThaiAstrologyRulesResult,
  ThaiPlanet,
  ThaiPlanetCode,
  ThaksaEntry,
  YammAtthakalaResult,
} from "./types";

export const THAI_PLANETS: Record<ThaiPlanetCode, ThaiPlanet> = {
  1: { code: 1, thaiNumeral: "๑", name_th: "พระอาทิตย์", name_en: "Sun", element_th: "ไฟ", element_en: "Fire" },
  2: { code: 2, thaiNumeral: "๒", name_th: "พระจันทร์", name_en: "Moon", element_th: "ดิน", element_en: "Earth" },
  3: { code: 3, thaiNumeral: "๓", name_th: "พระอังคาร", name_en: "Mars", element_th: "ลม", element_en: "Air" },
  4: { code: 4, thaiNumeral: "๔", name_th: "พระพุธ", name_en: "Mercury", element_th: "น้ำ", element_en: "Water" },
  5: { code: 5, thaiNumeral: "๕", name_th: "พระพฤหัสบดี", name_en: "Jupiter", element_th: "ดิน", element_en: "Earth" },
  6: { code: 6, thaiNumeral: "๖", name_th: "พระศุกร์", name_en: "Venus", element_th: "น้ำ", element_en: "Water" },
  7: { code: 7, thaiNumeral: "๗", name_th: "พระเสาร์", name_en: "Saturn", element_th: "ไฟ", element_en: "Fire" },
  8: { code: 8, thaiNumeral: "๘", name_th: "พระราหู", name_en: "Rahu", element_th: "ลม", element_en: "Air" },
};

// Canonical clockwise Thaksa cycle (ทักษามหายุค): 1 -> 2 -> 3 -> 4 -> 7 -> 5 -> 8 -> 6
export const THAKSA_ORDER: ThaiPlanetCode[] = [1, 2, 3, 4, 7, 5, 8, 6];

const THAKSA_POSITIONS = [
  { position_th: "บริวาร", position_en: "Boriwan", meaning_th: "คนรอบข้าง ครอบครัว เพื่อนร่วมงาน ผู้ใต้บังคับบัญชา", meaning_en: "Companions, family, team, and people around you" },
  { position_th: "อายุ", position_en: "Ayu", meaning_th: "สุขภาพ ความเป็นอยู่ วิถีชีวิต และความยืนยาว", meaning_en: "Health, vitality, daily wellbeing, and longevity" },
  { position_th: "เดช", position_en: "Dech", meaning_th: "อำนาจ บารมี ชื่อเสียง ความน่าเชื่อถือ", meaning_en: "Authority, influence, confidence, and reputation" },
  { position_th: "ศรี", position_en: "Si", meaning_th: "สิริมงคล โชคลาภ เสน่ห์ และความสำเร็จ", meaning_en: "Auspiciousness, fortune, charm, and prosperity" },
  { position_th: "มูละ", position_en: "Mula", meaning_th: "ทรัพย์สิน รากฐาน บ้าน ที่ดิน มรดก", meaning_en: "Assets, foundation, property, and stability" },
  { position_th: "อุตสาหะ", position_en: "Utsaha", meaning_th: "ความขยันหมั่นเพียร การงาน ความรับผิดชอบ", meaning_en: "Diligence, career effort, and perseverance" },
  { position_th: "มนตรี", position_en: "Montri", meaning_th: "ผู้ใหญ่ ครูอาจารย์ ผู้อุปถัมภ์ค้ำชู", meaning_en: "Mentors, elders, and supportive patrons" },
  { position_th: "กาลกิณี", position_en: "Kalakini", meaning_th: "อุปสรรค ข้อควรระมัดระวัง และบทเรียนชีวิต", meaning_en: "Obstacles, caution areas, and life lessons" },
] as const;

const WEEKDAYS_TH = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Map JS getDay() (0=Sun..6=Sat) to Thai planet code
const WEEKDAY_PLANET: Record<number, ThaiPlanetCode> = {
  0: 1,
  1: 2,
  2: 3,
  3: 4,
  4: 5,
  5: 6,
  6: 7,
};

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function formatMinutes(total: number): string {
  const norm = ((Math.round(total) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function computeThaksa(startPlanet: ThaiPlanetCode): ThaksaEntry[] {
  const startIdx = THAKSA_ORDER.indexOf(startPlanet);
  return THAKSA_POSITIONS.map((pos, offset) => {
    const code = THAKSA_ORDER[(startIdx + offset) % THAKSA_ORDER.length];
    return {
      ...pos,
      planet: THAI_PLANETS[code],
    };
  });
}

/**
 * Computes Yamm Atthakala (ยามอัฐกาล — 8 equal daytime & 8 equal nighttime periods).
 * Uses conventional mean sunrise 06:00 and sunset 18:00 (90 min per period) unless
 * verified ephemeris sunrise/sunset are provided.
 */
export function computeYammAtthakala(
  weekdayPlanet: ThaiPlanetCode,
  timeHHmm: string,
  sunriseHHmm?: string | null,
  sunsetHHmm?: string | null
): YammAtthakalaResult {
  const hasEphemeris = Boolean(sunriseHHmm && sunsetHHmm);
  const sunrise = parseMinutes(sunriseHHmm || "06:00");
  const sunset = parseMinutes(sunsetHHmm || "18:00");
  const current = parseMinutes(timeHHmm);

  const isDaytime = current >= sunrise && current < sunset;
  const spanStart = isDaytime ? sunrise : current >= sunset ? sunset : sunset - 1440;
  const spanLength = isDaytime ? sunset - sunrise : 1440 - (sunset - sunrise);
  const periodLen = spanLength / 8;

  const elapsed = current - spanStart;
  const periodIndex = Math.min(7, Math.max(0, Math.floor(elapsed / periodLen)));

  // Daytime starts from the weekday planet; nighttime shifts by 4 positions in the Atthakala cycle
  const baseIdx = THAKSA_ORDER.indexOf(weekdayPlanet);
  const startIdx = isDaytime ? baseIdx : (baseIdx + 4) % 8;
  const rulerCode = THAKSA_ORDER[(startIdx + periodIndex) % 8];

  return {
    is_daytime: isDaytime,
    period_number: periodIndex + 1,
    start_time: formatMinutes(spanStart + periodIndex * periodLen),
    end_time: formatMinutes(spanStart + (periodIndex + 1) * periodLen),
    ruler: THAI_PLANETS[rulerCode],
    sunrise_source: hasEphemeris ? "ephemeris" : "conventional_mean_0600_1800",
  };
}

export function computeThaiAstrologyRules(
  input: BirthInput,
  sunriseLocal?: string | null,
  sunsetLocal?: string | null
): ThaiAstrologyRulesResult {
  const [y, m, d] = input.date.split("-").map(Number);
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const weekdayIndex = dateObj.getUTCDay();

  const hasValidTime = Boolean(!input.time_unknown && input.time && /^\d{2}:\d{2}$/.test(input.time));
  const timeMinutes = hasValidTime ? parseMinutes(input.time!) : null;

  const applyWedNight = input.wednesday_night_rahu !== false;
  const isWednesdayNight = Boolean(
    applyWedNight && weekdayIndex === 3 && timeMinutes !== null && timeMinutes >= 18 * 60
  );

  const rulingCode: ThaiPlanetCode = isWednesdayNight ? 8 : WEEKDAY_PLANET[weekdayIndex];
  const rulingPlanet = THAI_PLANETS[rulingCode];
  const thaksa = computeThaksa(rulingCode);

  const yamm = hasValidTime
    ? computeYammAtthakala(rulingCode, input.time!, sunriseLocal, sunsetLocal)
    : null;

  return {
    weekday_index: weekdayIndex,
    weekday_th: isWednesdayNight ? "พุธ (กลางคืน)" : WEEKDAYS_TH[weekdayIndex],
    weekday_en: isWednesdayNight ? "Wednesday (Night)" : WEEKDAYS_EN[weekdayIndex],
    is_wednesday_night: isWednesdayNight,
    ruling_planet: rulingPlanet,
    thaksa,
    yamm,
  };
}
