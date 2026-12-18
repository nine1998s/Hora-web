import crypto from "crypto";
import type { AstrologyCalculationRecord, BirthInput } from "./types";
import { getDefaultEphemerisProvider, type AstronomicalDataProvider } from "./ephemeris";
import { computeThaiAstrologyRules } from "./rules";
import { buildInterpretationDraft } from "./interpretation";

export const ASTROLOGY_ENGINE_VERSION = "1.0.0-rules";

export async function runAstrologyCalculation(
  input: BirthInput,
  ephemerisProvider: AstronomicalDataProvider = getDefaultEphemerisProvider()
): Promise<AstrologyCalculationRecord> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    throw new Error("Invalid birth date format (expected YYYY-MM-DD)");
  }

  const normalizedInput: BirthInput = {
    date: input.date,
    time: input.time_unknown ? null : input.time || null,
    time_unknown: Boolean(input.time_unknown || !input.time),
    timezone: input.timezone || "Asia/Bangkok",
    birthplace: input.birthplace || null,
    wednesday_night_rahu: input.wednesday_night_rahu !== false,
  };

  const ephemeris = await ephemerisProvider.compute(normalizedInput);
  const rules = computeThaiAstrologyRules(
    normalizedInput,
    ephemeris.sunrise_local,
    ephemeris.sunset_local
  );
  const interpretation = buildInterpretationDraft(rules, ephemeris);

  return {
    id: `calc-${crypto.randomUUID().slice(0, 8)}`,
    engine_version: ASTROLOGY_ENGINE_VERSION,
    method: "thai_traditional_rules",
    computed_at: new Date().toISOString(),
    inputs: normalizedInput,
    ephemeris,
    rules,
    interpretation,
  };
}

export * from "./types";
export * from "./rules";
export * from "./ephemeris";
export * from "./interpretation";
