import rawData from "../../../../ARMKANGHORA_HORATHAINU_DATA.json";
import type { HorathainuData } from "../../../../hora-engine.mjs";

export const HORATHAINU_DATA = rawData as unknown as HorathainuData;

export const HORATHAINU_STATS = {
  weekdays: 7,
  yamsPerDay: 16,
  totalCharts: 112,
  cellsPerChart: 12,
  totalCells: 1344,
} as const;
