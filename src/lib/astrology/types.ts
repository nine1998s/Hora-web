export type ThaiPlanetCode = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface ThaiPlanet {
  code: ThaiPlanetCode;
  thaiNumeral: string;
  name_th: string;
  name_en: string;
  element_th: string;
  element_en: string;
}

export interface BirthInput {
  date: string; // YYYY-MM-DD
  time?: string | null; // HH:mm
  time_unknown?: boolean;
  timezone?: string; // default Asia/Bangkok
  birthplace?: string | null;
  wednesday_night_rahu?: boolean; // default true
}

export interface PlanetaryPosition {
  planet: ThaiPlanetCode;
  longitude_deg: number;
  sign_index: number; // 0 = Aries (เมษ) .. 11 = Pisces (มีน)
  degree_in_sign: number;
  retrograde: boolean;
}

export interface AstronomicalDataResult {
  status: "computed" | "ephemeris_not_configured";
  provider: string;
  ayanamsa?: string;
  positions: PlanetaryPosition[];
  lagna_longitude_deg?: number | null;
  sunrise_local?: string | null;
  sunset_local?: string | null;
  note: string;
}

export interface ThaksaEntry {
  position_th: string;
  position_en: string;
  meaning_th: string;
  meaning_en: string;
  planet: ThaiPlanet;
}

export interface YammAtthakalaResult {
  is_daytime: boolean;
  period_number: number; // 1..8
  start_time: string;
  end_time: string;
  ruler: ThaiPlanet;
  sunrise_source: "ephemeris" | "conventional_mean_0600_1800";
}

export interface ThaiAstrologyRulesResult {
  weekday_index: number; // 0=Sun..6=Sat
  weekday_th: string;
  weekday_en: string;
  is_wednesday_night: boolean;
  ruling_planet: ThaiPlanet;
  thaksa: ThaksaEntry[];
  yamm: YammAtthakalaResult | null;
}

export interface InterpretationDraft {
  summary_th: string;
  summary_en: string;
  key_points_th: string[];
  key_points_en: string[];
  astrologer_review_required: boolean;
}

export interface AstrologyCalculationRecord {
  id: string;
  engine_version: string;
  method: "thai_traditional_rules";
  computed_at: string;
  inputs: BirthInput;
  ephemeris: AstronomicalDataResult;
  rules: ThaiAstrologyRulesResult;
  interpretation: InterpretationDraft;
}
