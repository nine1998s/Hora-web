import type { AstronomicalDataResult, BirthInput } from "./types";

export interface AstronomicalDataProvider {
  readonly name: string;
  compute(input: BirthInput): Promise<AstronomicalDataResult>;
}

/**
 * Default honest provider: NEVER fabricates planetary positions or Lagna degrees.
 * Swap in a verified library (e.g., Swiss Ephemeris or astronomy-engine with Lahiri
 * or Suryasiddhanta ayanamsa) when astronomical precision is required.
 */
export class UnconfiguredEphemerisProvider implements AstronomicalDataProvider {
  readonly name = "none (ephemeris not configured)";

  async compute(_input: BirthInput): Promise<AstronomicalDataResult> {
    void _input;
    return {
      status: "ephemeris_not_configured",
      provider: this.name,
      positions: [],
      lagna_longitude_deg: null,
      sunrise_local: null,
      sunset_local: null,
      note: "No verified astronomical ephemeris is configured. Planetary longitudes and exact Lagna degrees are intentionally omitted rather than fabricated.",
    };
  }
}

export function getDefaultEphemerisProvider(): AstronomicalDataProvider {
  return new UnconfiguredEphemerisProvider();
}
