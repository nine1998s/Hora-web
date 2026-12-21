export type CalendarEra = "BE" | "CE";
export type TimeAccuracy = "exact" | "approximate" | "unknown";
export type CalculationMethodCode = "nirayana" | "suriyayatra";
export type AyanamsaCode = "lahiri" | "fagan_bradley" | "raman" | "krishnamurti" | "tropical";
export type AscendantMethodCode = "astronomical_sidereal" | "thai_antonati_standard" | "astronomical_tropical";
export type HouseSystemCode = "whole_sign" | "equal" | "sripati_bhava";
export type PlanetSetCode = "thai_traditional_10" | "vedic_9" | "extended_12";
export type KetuModeCode = "thai_ketu" | "south_node";
export type NodeModeCode = "mean" | "true";

export type ValidationStatus =
  | "PASS"
  | "FAIL"
  | "UNVERIFIED"
  | "NOT IMPLEMENTED"
  | "INCOMPATIBLE METHOD";

export type PlanetCode =
  | "sun"
  | "moon"
  | "mars"
  | "mercury"
  | "jupiter"
  | "venus"
  | "saturn"
  | "rahu"
  | "ketu"
  | "uranus"
  | "neptune"
  | "pluto";

export interface BirthInput {
  full_name?: string;
  calendar_era: CalendarEra;
  /** Year as entered (e.g. 2538 for BE or 1995 for CE) */
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour?: number; // 0-23 (defaults to 12 if unknown)
  minute?: number; // 0-59
  second?: number; // 0-59
  time_accuracy: TimeAccuracy;
  country?: string;
  province?: string;
  district?: string;
  birthplace: string;
  latitude: number;
  longitude: number;
  iana_timezone: string;
}

export interface TransitInput {
  calendar_era: CalendarEra;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second?: number;
  location_label: string;
  latitude: number;
  longitude: number;
  iana_timezone: string;
}

export interface CalculationConfig {
  method: CalculationMethodCode;
  ayanamsa: AyanamsaCode;
  ascendant_method: AscendantMethodCode;
  house_system: HouseSystemCode;
  planet_set: PlanetSetCode;
  ketu_mode: KetuModeCode;
  node_mode: NodeModeCode;
  wednesday_night_rahu: boolean;
}

export interface ResolvedDateTime {
  calendar_era: CalendarEra;
  original_date_str: string;
  original_time_str: string;
  gregorian: { year: number; month: number; day: number };
  buddhist_year: number;
  iana_timezone: string;
  utc_offset_minutes: number;
  utc_offset_label: string;
  is_dst: boolean;
  utc_iso: string;
  utc_date: Date;
  jd_ut: number;
  jd_tt: number;
  gmst_deg: number;
  /** 0 = Sunday .. 6 = Saturday in local civil time */
  civil_weekday: number;
  /** 0 = Sunday .. 6 = Saturday in Thai astrological day (06:00 boundary) */
  astro_weekday: number;
  /** 7 = Wednesday Night (พุธกลางคืน/ราหู) when applicable */
  taksa_day_index: number;
}

export interface DmsValue {
  degrees: number;
  minutes: number;
  seconds: number;
  formatted: string;
  short: string;
}

export interface PlanetPosition {
  code: PlanetCode;
  thai_numeral: string;
  symbol: string;
  name_th: string;
  name_en: string;
  longitude_tropical: number;
  longitude_sidereal: number;
  /** Primary longitude used for chart placement under selected config */
  longitude: number;
  latitude: number | null;
  distance_au: number | null;
  speed_deg_per_day: number | null;
  is_retrograde: boolean;
  sign_index: number; // 0 = Aries (เมษ) .. 11 = Pisces (มีน)
  degree_in_sign: number;
  dms: DmsValue;
  nakshatra_index: number; // 0..26
  nakshatra_th: string;
  nakshatra_en: string;
  roek_th: string; // ทลิทโท, มหัทธโน, โจโร, ภูมิปาโล, เทศาตรี, เทวี, เพชฌฆาต, ราชา, สมโณ
  pada: number; // 1..4
  house_number: number; // 1..12
  navamsa_sign: number; // D9 0..11
  drekkana_sign: number; // D3 0..11
  dasamsa_sign: number; // D10 0..11
  calculation_note?: string;
}

export interface AscendantResult {
  method: AscendantMethodCode;
  convention_note: string;
  longitude_tropical: number;
  longitude_sidereal: number;
  longitude: number;
  sign_index: number;
  degree_in_sign: number;
  dms: DmsValue;
  nakshatra_index: number;
  nakshatra_th: string;
  roek_th: string;
  pada: number;
  navamsa_sign: number;
  drekkana_sign: number;
  dasamsa_sign: number;
  sunrise_local_iso?: string | null;
  lmt_time_str?: string;
  lmt_correction_minutes?: number;
  validation_status: ValidationStatus;
}

export interface HouseCusp {
  house_number: number; // 1..12
  cusp_longitude: number;
  midpoint_longitude: number;
  sign_index: number;
  degree_in_sign: number;
  name_th: string;
  name_en: string;
}

export interface AspectRecord {
  planet_a: PlanetCode;
  planet_b: PlanetCode;
  type: "conjunction" | "opposition" | "trine" | "square" | "sextile";
  name_th: string;
  name_en: string;
  exact_angle: number;
  actual_angle: number;
  orb: number;
}

export interface TaksaSlot {
  role_th: string;
  role_en: string;
  planet_code: PlanetCode;
  thai_numeral: string;
  planet_name_th: string;
  is_birth_day: boolean;
}

export interface TaksaResult {
  day_label_th: string;
  day_label_en: string;
  birth_planet: PlanetCode;
  slots: TaksaSlot[];
  maha_taksa_age?: number;
  maha_taksa_ruler?: TaksaSlot;
  maha_taksa_slots?: TaksaSlot[];
}

export interface TriWaiPeriod {
  stage: "first" | "second" | "third";
  label_th: string;
  label_en: string;
  age_range: string;
  planet_code: PlanetCode;
  thai_numeral: string;
  planet_name_th: string;
  sign_index: number;
  is_current: boolean;
}

export interface DashaPeriod {
  lord: PlanetCode;
  thai_numeral: string;
  lord_th: string;
  lord_en: string;
  years: number;
  start_iso: string;
  end_iso: string;
  is_current: boolean;
}

export interface TanuSesResult {
  moon_sign_index: number;
  asc_sign_index: number;
  remainder: number;
  planet_code: PlanetCode;
  thai_numeral: string;
  planet_name_th: string;
  formula_note: string;
}

export interface ThaiTechniquesResult {
  taksa: TaksaResult;
  tri_wai: TriWaiPeriod[];
  vimshottari: {
    moon_nakshatra_th: string;
    balance_years: number;
    periods: DashaPeriod[];
    current_mahadasha: DashaPeriod | null;
    current_antardashas: DashaPeriod[];
  };
  ashtottari: {
    status: ValidationStatus;
    note: string;
    periods: DashaPeriod[];
  };
  tanu_ses: TanuSesResult | null;
  aspects: AspectRecord[];
}

export interface ChartSnapshot {
  kind: "natal" | "transit";
  resolved_time: ResolvedDateTime;
  latitude: number;
  longitude: number;
  location_label: string;
  ayanamsa_code: AyanamsaCode;
  ayanamsa_deg: number;
  ascendant: AscendantResult | null;
  houses: HouseCusp[];
  planets: PlanetPosition[];
}

export interface ThaiAstrologyResult {
  engine_name: string;
  engine_version: string;
  ephemeris_name: string;
  ephemeris_version: string;
  ephemeris_license: string;
  computed_at_iso: string;
  input_hash: string;
  config: CalculationConfig;
  validation_status: ValidationStatus;
  coordinate_convention: string;
  disclaimer_th: string;
  disclaimer_en: string;
  natal: ChartSnapshot;
  transit: ChartSnapshot | null;
  techniques: ThaiTechniquesResult;
  natal_transit_aspects: AspectRecord[];
}

export interface ThaiAstrologyRequest {
  birth: BirthInput;
  transit?: TransitInput | null;
  config: Partial<CalculationConfig>;
  /** Reference date for current age / Maha-Taksa / Dasha highlighting (defaults to transit or now) */
  as_of_iso?: string;
}
