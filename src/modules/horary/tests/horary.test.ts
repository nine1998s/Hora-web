import { describe, expect, it } from "vitest";
import { HoraryEngine, HORARY_PLACEHOLDER_VERSION } from "../engine";
import { horaryFeedbackSchema, horaryRequestSchema } from "../schemas";
import { buildEightPeriodWindows, buildRecordedIso } from "../calculations/time-context";
import { buildIdempotencyKey } from "../services/store";

describe("ARMKANGHORA Horary Module (Development Placeholder)", () => {
  const baseInput = {
    question_text: "ควรรับข้อเสนอเปลี่ยนงานใหม่ในไตรมาสนี้หรือไม่?",
    category: "career",
    locale: "th" as const,
    date: "2026-12-22",
    time: "09:15",
    timezone: "Asia/Bangkok",
    location_label: "กรุงเทพมหานคร",
    timestamp_source: "user_confirmed" as const,
  };

  it("validates question length, empty input, and timestamp format", () => {
    expect(horaryRequestSchema.safeParse({ ...baseInput, question_text: "   " }).success).toBe(false);
    expect(horaryRequestSchema.safeParse({ ...baseInput, question_text: "abc" }).success).toBe(false);
    expect(horaryRequestSchema.safeParse({ ...baseInput, question_text: "x".repeat(501) }).success).toBe(false);
    expect(horaryRequestSchema.safeParse({ ...baseInput, time: "25:99" }).success).toBe(false);
    expect(horaryRequestSchema.safeParse(baseInput).success).toBe(true);
  });

  it("formats Asia/Bangkok and UTC recorded timestamps consistently", () => {
    expect(buildRecordedIso("2026-12-22", "09:15", "Asia/Bangkok")).toBe("2026-12-22T09:15:00+07:00");
    expect(buildRecordedIso("2026-12-22", "09:15", "UTC")).toBe("2026-12-22T09:15:00Z");
  });

  it("divides daytime and nighttime into 8 equal 90-minute structural windows", () => {
    const day = buildEightPeriodWindows("06:00");
    expect(day.is_daytime).toBe(true);
    expect(day.active_index).toBe(0);
    expect(day.windows).toHaveLength(8);
    expect(day.windows[0]).toMatchObject({ start: "06:00", end: "07:30" });

    const night = buildEightPeriodWindows("18:30");
    expect(night.is_daytime).toBe(false);
    expect(night.active_index).toBe(0);
    expect(night.windows[0]).toMatchObject({ start: "18:00", end: "19:30" });
  });

  it("is strictly repeatable (deterministic) and marks output as development placeholder", () => {
    const a = HoraryEngine.calculate(baseInput);
    const b = HoraryEngine.calculate(baseInput);
    expect(a).toEqual(b);
    expect(a.method_version).toBe(HORARY_PLACEHOLDER_VERSION);
    expect(a.is_development_placeholder).toBe(true);
    expect(a.rules_verified).toBe(false);
    expect(a.interpretation.status).toBe("awaiting_verified_rules");
  });

  it("keeps chart active sector consistent with calculated period number", () => {
    const out = HoraryEngine.calculate({ ...baseInput, locale: "en", time: "09:15" });
    expect(out.chart.sectors).toHaveLength(8);
    const activeSectors = out.chart.sectors.filter((s) => s.is_active);
    expect(activeSectors).toHaveLength(1);
    expect(activeSectors[0].index).toBe(out.period_number - 1);
    expect(out.chart.active_sector_index).toBe(out.period_number - 1);
  });

  it("generates identical idempotency keys for duplicate submissions", () => {
    const k1 = buildIdempotencyKey("a:anon-1", baseInput);
    const k2 = buildIdempotencyKey("a:anon-1", { ...baseInput, question_text: `  ${baseInput.question_text}  ` });
    const k3 = buildIdempotencyKey("a:anon-2", baseInput);
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });

  it("validates feedback ratings between 1 and 5", () => {
    expect(horaryFeedbackSchema.safeParse({ calculation_id: "hrc-1", rating: 0 }).success).toBe(false);
    expect(horaryFeedbackSchema.safeParse({ calculation_id: "hrc-1", rating: 6 }).success).toBe(false);
    expect(horaryFeedbackSchema.safeParse({ calculation_id: "hrc-1", rating: 5, comment: "Clear UI" }).success).toBe(true);
  });
});
