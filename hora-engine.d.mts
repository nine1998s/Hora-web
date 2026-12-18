export interface HorathainuChart {
  readonly cells: readonly string[];
  readonly asc: number;
  readonly first: number;
  readonly sourceTimes: readonly string[];
  readonly score?: number;
}

export type HorathainuData = readonly (readonly HorathainuChart[])[];
export type RingMode = "time" | "zodiac" | "house";

export interface PlanetInfo {
  digit: string;
  thaiNumeral: string;
  name_th: string;
  name_en: string;
}

export interface HoraResult {
  version: string;
  mode: "LIVE" | "MANUAL";
  timezone: string;
  dateStr: string | null;
  timeStr: string;
  h: number;
  m: number;
  s: number;
  sec: number;
  civilDay: number;
  day: number;
  dayNameTh: string;
  dayNameEn: string;
  elapsed: number;
  idx: number;
  offset: number;
  yam: number;
  period: "กลางวัน" | "กลางคืน";
  periodEn: "Daytime" | "Nighttime";
  isDaytime: boolean;
  yamStart: string;
  yamEnd: string;
  k: number;
  activeCell: number;
  activeSignTh: string;
  activeSignEn: string;
  activeHouseTh: string;
  activeHouseEn: string;
  asc: number;
  ascSignTh: string;
  ascSignEn: string;
  first: number;
  planets: string;
  planetList: PlanetInfo[];
  chartIndex: number;
  secondsToNextCell: number;
  secondsToNextYam: number;
  cellInterval: {
    startSec: number;
    endSec: number;
    start: string;
    end: string;
    startColon: string;
    endColon: string;
  };
  chart: HorathainuChart;
}

export const ENGINE_VERSION: string;
export const TIMEZONE: string;
export const WEEKDAYS_TH: readonly string[];
export const WEEKDAYS_EN: readonly string[];
export const SIGNS: readonly string[];
export const SIGNS_EN: readonly string[];
export const SIGN_SYMBOLS: readonly string[];
export const HOUSES: readonly string[];
export const HOUSES_EN: readonly string[];
export const PLANETS: Record<string, PlanetInfo>;

export function mod(x: number, n: number): number;
export function toThaiDigits(str: string): string;
export function decodePlanets(digitString: string): PlanetInfo[];
export function formatCountdown(totalSeconds: number): string;
export function formatSecDot(totalSec: number): string;
export function formatSecColon(totalSec: number): string;
export function parseTimeString(input: string): { h: number; m: number; s: number };
export function getHoraLive(date: Date, data: HorathainuData): HoraResult;
export function getHoraManual(
  astrologicalDay: number,
  timeInput: string | { h: number; m: number; s?: number },
  data: HorathainuData
): HoraResult;
export function getRingLabels(chart: HorathainuChart, mode?: RingMode, locale?: "th" | "en"): string[];
