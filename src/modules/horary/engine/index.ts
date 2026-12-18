import type {
  HoraryCalculationInput,
  HoraryChartSector,
  HoraryEngineContract,
  HoraryEngineOutput,
} from "../types";
import {
  buildEightPeriodWindows,
  buildRecordedIso,
  getWeekdayLabels,
} from "../calculations/time-context";
import { buildPlaceholderInterpretation } from "../interpretations/templates";

export const HORARY_PLACEHOLDER_VERSION = "0.1.0-dev-placeholder";

/**
 * Development-only adapter exposing `HoraryEngine.calculate(input)`.
 * Strictly deterministic & repeatable. NEVER fabricates authentic ARMKANGHORA
 * Horathainu planetary positions or prediction rules.
 */
class DevelopmentPlaceholderHoraryEngine implements HoraryEngineContract {
  readonly version = HORARY_PLACEHOLDER_VERSION;
  readonly isPlaceholder = true;

  calculate(
    input: HoraryCalculationInput,
    templates?: { th: string; en: string }
  ): HoraryEngineOutput {
    const timezone = input.timezone || "Asia/Bangkok";
    const recordedAtIso = buildRecordedIso(input.date, input.time, timezone);
    const weekday = getWeekdayLabels(input.date);
    const { is_daytime, active_index, windows } = buildEightPeriodWindows(input.time);
    const activeWindow = windows[active_index];

    const sectors: HoraryChartSector[] = windows.map((w) => ({
      index: w.index,
      label_th: `ยามที่ ${w.period_number}`,
      label_en: `Period ${w.period_number}`,
      time_window: `${w.start}–${w.end}`,
      value_label_th: "รอยืนยันตำรา",
      value_label_en: "Awaiting rules",
      is_active: w.index === active_index,
      is_placeholder: true,
      detail_th: `ช่วงเวลา ${w.start}–${w.end} น. (${w.is_daytime ? "กลางวัน" : "กลางคืน"}) — ยังไม่กำหนดดาวเจ้าเรือนจนกว่าจะได้รับการยืนยันสูตรต้นฉบับ`,
      detail_en: `Window ${w.start}–${w.end} (${w.is_daytime ? "daytime" : "nighttime"}) — planetary rulership omitted until verified rules are configured.`,
    }));

    const interpretation = buildPlaceholderInterpretation({
      input: { ...input, timezone },
      recordedAtIso,
      weekdayTh: weekday.th,
      weekdayEn: weekday.en,
      periodNumber: activeWindow.period_number,
      isDaytime: is_daytime,
      windowRange: `${activeWindow.start}–${activeWindow.end}`,
      customTemplates: templates,
    });

    return {
      method_version: this.version,
      method_name_th: "โหมดพัฒนา — รอยืนยันตำราโหรทายหนูต้นฉบับ",
      method_name_en: "Dev Placeholder — Awaiting Verified Horathainu Rules",
      is_development_placeholder: true,
      rules_verified: false,
      recorded_at_iso: recordedAtIso,
      timezone,
      weekday_th: weekday.th,
      weekday_en: weekday.en,
      period_number: activeWindow.period_number,
      is_daytime,
      sunrise_convention: "conventional_mean_0600_1800",
      inputs: { ...input, timezone },
      chart: {
        geometry_type: "octagonal_8_period",
        active_sector_index: active_index,
        sectors,
        center_label_th: `ยามที่ ${activeWindow.period_number}`,
        center_label_en: `Period ${activeWindow.period_number}`,
        center_sub_th: "รอตำราต้นฉบับ",
        center_sub_en: "Awaiting Rules",
      },
      interpretation,
    };
  }
}

export const HoraryEngine: HoraryEngineContract = new DevelopmentPlaceholderHoraryEngine();
