import crypto from "crypto";
import { computeAscendant } from "./ascendant";
import { computeAyanamsaDeg } from "./ayanamsa";
import {
  DEFAULT_CONFIG,
  ENGINE_NAME,
  ENGINE_VERSION,
  EPHEMERIS_LICENSE,
  EPHEMERIS_NAME,
  EPHEMERIS_VERSION,
} from "./constants";
import { computeTanuSes } from "./divisional";
import { getPlanetaryPositions } from "./ephemeris";
import { computeHouses } from "./houses";
import { getSuriyayatraPositions, getSuriyayatraSunSidereal } from "./suriyayatra";
import {
  computeAspects,
  computeTaksa,
  computeTriWai,
  computeVimshottariDasha,
} from "./thai-techniques";
import { resolveDateTime } from "./time";
import type {
  CalculationConfig,
  ChartSnapshot,
  PlanetCode,
  ThaiAstrologyRequest,
  ThaiAstrologyResult,
} from "./types";

export * from "./types";
export * from "./constants";
export * from "./time";
export * from "./ayanamsa";
export * from "./divisional";
export { getPlanetaryPositions } from "./ephemeris";
export { getChulaSakaratInfo } from "./suriyayatra";
export { computeAscendant, computeAstronomicalAscendantTropical, computeAnthonathiFixed06Lmt } from "./ascendant";
export { computeHouses } from "./houses";
export { computeTaksa, computeTriWai, computeVimshottariDasha, computeAspects } from "./thai-techniques";

function buildSnapshot(params: {
  kind: "natal" | "transit";
  calendar_era: "BE" | "CE";
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  time_unknown: boolean;
  iana_timezone: string;
  latitude: number;
  longitude: number;
  location_label: string;
  config: CalculationConfig;
}): ChartSnapshot {
  const resolved = resolveDateTime({
    calendar_era: params.calendar_era,
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute,
    second: params.second,
    iana_timezone: params.iana_timezone,
    wednesday_night_rahu: params.config.wednesday_night_rahu,
  });

  const ayanamsaCode = params.config.method === "suriyayatra" ? "lahiri" : params.config.ayanamsa;
  const ayanamsaDeg = computeAyanamsaDeg(ayanamsaCode, resolved.jd_tt);

  const sunOverride =
    params.config.method === "suriyayatra"
      ? getSuriyayatraSunSidereal(resolved.jd_ut)
      : undefined;

  const ascendant = params.time_unknown
    ? null
    : computeAscendant(
        resolved,
        params.latitude,
        params.longitude,
        params.config.ascendant_method,
        ayanamsaCode,
        sunOverride
      );

  const ascSignIndex = ascendant ? ascendant.sign_index : 0;
  const planets =
    params.config.method === "suriyayatra"
      ? getSuriyayatraPositions(resolved, params.config, ascSignIndex)
      : getPlanetaryPositions(resolved, params.config, ascSignIndex);

  const houses = ascendant
    ? computeHouses(
        ascendant.longitude,
        params.config.house_system,
        resolved,
        params.longitude,
        ayanamsaCode === "tropical" ? 0 : ayanamsaDeg
      )
    : [];

  return {
    kind: params.kind,
    resolved_time: resolved,
    latitude: params.latitude,
    longitude: params.longitude,
    location_label: params.location_label,
    ayanamsa_code: ayanamsaCode,
    ayanamsa_deg: Number(ayanamsaDeg.toFixed(6)),
    ascendant,
    houses,
    planets,
  };
}

export function calculateThaiAstrology(req: ThaiAstrologyRequest): ThaiAstrologyResult {
  const config: CalculationConfig = { ...DEFAULT_CONFIG, ...(req.config ?? {}) };
  const timeUnknown = req.birth.time_accuracy === "unknown";

  const natal = buildSnapshot({
    kind: "natal",
    calendar_era: req.birth.calendar_era,
    year: req.birth.year,
    month: req.birth.month,
    day: req.birth.day,
    hour: timeUnknown ? 12 : (req.birth.hour ?? 12),
    minute: timeUnknown ? 0 : (req.birth.minute ?? 0),
    second: timeUnknown ? 0 : (req.birth.second ?? 0),
    time_unknown: timeUnknown,
    iana_timezone: req.birth.iana_timezone,
    latitude: req.birth.latitude,
    longitude: req.birth.longitude,
    location_label: req.birth.birthplace,
    config,
  });

  const transit = req.transit
    ? buildSnapshot({
        kind: "transit",
        calendar_era: req.transit.calendar_era,
        year: req.transit.year,
        month: req.transit.month,
        day: req.transit.day,
        hour: req.transit.hour,
        minute: req.transit.minute,
        second: req.transit.second ?? 0,
        time_unknown: false,
        iana_timezone: req.transit.iana_timezone,
        latitude: req.transit.latitude,
        longitude: req.transit.longitude,
        location_label: req.transit.location_label,
        config,
      })
    : null;

  const asOfUtc = req.as_of_iso
    ? new Date(req.as_of_iso)
    : transit
      ? transit.resolved_time.utc_date
      : new Date();
  const ageYears = Math.max(
    0,
    (asOfUtc.getTime() - natal.resolved_time.utc_date.getTime()) / (365.2425 * 86400 * 1000)
  );

  const moon = natal.planets.find((p) => p.code === "moon");
  const planetSignMap: Partial<Record<PlanetCode, number>> = {};
  for (const p of natal.planets) planetSignMap[p.code] = p.sign_index;

  const taksa = computeTaksa(natal.resolved_time.taksa_day_index, ageYears);
  const tri_wai = computeTriWai(natal.ascendant?.sign_index ?? 0, ageYears);
  const vimshottari = computeVimshottariDasha(
    moon?.longitude_sidereal ?? 0,
    natal.resolved_time.utc_date,
    asOfUtc
  );
  const tanu_ses =
    natal.ascendant && moon
      ? computeTanuSes(natal.ascendant.sign_index, planetSignMap, moon.sign_index)
      : null;
  const aspects = computeAspects(natal.planets);
  const natal_transit_aspects = transit ? computeAspects(natal.planets, transit.planets) : [];

  const canonicalKey = JSON.stringify({ birth: req.birth, transit: req.transit ?? null, config });
  const input_hash = crypto.createHash("sha256").update(canonicalKey).digest("hex").slice(0, 24);

  const coordConv =
    config.method === "suriyayatra"
      ? "Classical Thai Suriyayatra sidereal (Chulasakarat epoch JD 1954168.050762, mean + manda)"
      : config.ayanamsa === "tropical"
        ? "Apparent geocentric true ecliptic of date (Tropical)"
        : `Apparent geocentric true ecliptic of date minus ${config.ayanamsa} Ayanamsa (Sidereal)`;

  return {
    engine_name: ENGINE_NAME,
    engine_version: ENGINE_VERSION,
    ephemeris_name: config.method === "suriyayatra" ? "Classical Suriyayatra (Internal)" : EPHEMERIS_NAME,
    ephemeris_version: config.method === "suriyayatra" ? "1.0.0" : EPHEMERIS_VERSION,
    ephemeris_license: EPHEMERIS_LICENSE,
    computed_at_iso: new Date().toISOString(),
    input_hash,
    config,
    validation_status: "UNVERIFIED",
    coordinate_convention: coordConv,
    disclaimer_th:
      "คำนวณด้วยเอนจินอิสระของ ARMKANGHORA (astronomy-engine MIT / คัมภีร์สุริยยาตร์) — ชุดเปรียบเทียบ MyHora 30 กรณีอยู่ระหว่างรอการเก็บค่าอ้างอิงจริง (UNVERIFIED)",
    disclaimer_en:
      "Computed independently by ARMKANGHORA (astronomy-engine MIT / classical Suriyayatra). The 30-case MyHora benchmark dataset is currently UNVERIFIED pending captured reference outputs.",
    natal,
    transit,
    techniques: {
      taksa,
      tri_wai,
      vimshottari,
      ashtottari: {
        status: "NOT IMPLEMENTED",
        note: "อัษโตตรีทศา (108-year cycle) is pending verified Abhijit/Ardra-start rule documentation before enabling.",
        periods: [],
      },
      tanu_ses,
      aspects,
    },
    natal_transit_aspects,
  };
}
