import type { Locale } from "@/types";

export type HoraryTimestampSource = "server_capture" | "user_confirmed" | "user_adjusted";

export interface HoraryCalculationInput {
  question_text: string;
  category?: string | null;
  locale: Locale;
  date: string; // YYYY-MM-DD in target timezone
  time: string; // HH:mm in target timezone
  timezone: string; // e.g., Asia/Bangkok
  location_label?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  timestamp_source: HoraryTimestampSource;
}

export interface HoraryChartSector {
  index: number; // 0..7
  label_th: string;
  label_en: string;
  time_window: string;
  value_label_th: string;
  value_label_en: string;
  is_active: boolean;
  is_placeholder: boolean;
  detail_th: string;
  detail_en: string;
}

export interface HoraryChartData {
  geometry_type: "octagonal_8_period";
  active_sector_index: number;
  sectors: HoraryChartSector[];
  center_label_th: string;
  center_label_en: string;
  center_sub_th: string;
  center_sub_en: string;
}

export interface HoraryInterpretation {
  status: "awaiting_verified_rules" | "rule_generated" | "astrologer_reviewed";
  locale: Locale;
  facts: string[];
  summary: string;
  guidance: string;
  uncertainty_note: string;
  next_steps: string[];
}

export interface HoraryEngineOutput {
  method_version: string;
  method_name_th: string;
  method_name_en: string;
  is_development_placeholder: boolean;
  rules_verified: boolean;
  recorded_at_iso: string;
  timezone: string;
  weekday_th: string;
  weekday_en: string;
  period_number: number; // 1..8
  is_daytime: boolean;
  sunrise_convention: "conventional_mean_0600_1800";
  inputs: HoraryCalculationInput;
  chart: HoraryChartData;
  interpretation: HoraryInterpretation;
}

export interface HoraryTrialSettings {
  trial_enabled: boolean;
  guest_trial_enabled: boolean;
  trial_limit_per_user: number;
  daily_rate_limit: number;
  cta_label_th: string;
  cta_label_en: string;
  cta_href: string;
  placeholder_template_th: string;
  placeholder_template_en: string;
}

export interface HoraryMethodVersion {
  id: string;
  version: string;
  name_th: string;
  name_en: string;
  status: "development_placeholder" | "draft" | "verified_active" | "deprecated";
  description: string;
  rules_verified: boolean;
  is_active: boolean;
  created_at: string;
}

export interface StoredHoraryRecord {
  id: string; // calculation id
  question_id: string;
  user_id: string | null;
  anonymous_session_id: string | null;
  idempotency_key: string;
  status: "completed" | "error";
  error_message: string | null;
  duration_ms: number;
  result: HoraryEngineOutput | null;
  created_at: string;
}

export interface HoraryFeedback {
  id: string;
  calculation_id: string;
  user_id: string | null;
  anonymous_session_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface HoraryEngineContract {
  readonly version: string;
  readonly isPlaceholder: boolean;
  calculate(input: HoraryCalculationInput, templates?: { th: string; en: string }): HoraryEngineOutput;
}
