import { describe, expect, it } from "vitest";
import { computeThaksa, computeThaiAstrologyRules, runAstrologyCalculation } from "@/lib/astrology";

describe("Modular Thai Astrology Engine", () => {
  it("computes the canonical 8-position Thaksa cycle for Sunday (Sun = 1)", () => {
    const thaksa = computeThaksa(1);
    expect(thaksa).toHaveLength(8);
    expect(thaksa.map((t) => t.planet.code)).toEqual([1, 2, 3, 4, 7, 5, 8, 6]);
    expect(thaksa[0].position_th).toBe("บริวาร");
    expect(thaksa[3].position_th).toBe("ศรี");
    expect(thaksa[3].planet.code).toBe(4); // Mercury
    expect(thaksa[7].position_th).toBe("กาลกิณี");
    expect(thaksa[7].planet.code).toBe(6); // Venus
  });

  it("distinguishes Wednesday daytime (Mercury = 4) vs Wednesday night (Rahu = 8)", () => {
    // 2026-12-16 is a Wednesday
    const day = computeThaiAstrologyRules({ date: "2026-12-16", time: "10:00" });
    expect(day.is_wednesday_night).toBe(false);
    expect(day.ruling_planet.code).toBe(4);

    const night = computeThaiAstrologyRules({ date: "2026-12-16", time: "20:00" });
    expect(night.is_wednesday_night).toBe(true);
    expect(night.ruling_planet.code).toBe(8);
  });

  it("computes Yamm Atthakala period 1 at 06:30 and omits Yamm when time is unknown", () => {
    const withTime = computeThaiAstrologyRules({ date: "2026-12-13", time: "06:30" }); // Sunday
    expect(withTime.yamm).not.toBeNull();
    expect(withTime.yamm?.is_daytime).toBe(true);
    expect(withTime.yamm?.period_number).toBe(1);
    expect(withTime.yamm?.ruler.code).toBe(1);
    expect(withTime.yamm?.sunrise_source).toBe("conventional_mean_0600_1800");

    const noTime = computeThaiAstrologyRules({ date: "2026-12-13", time_unknown: true });
    expect(noTime.yamm).toBeNull();
  });

  it("never fabricates planetary longitudes when ephemeris is unconfigured", async () => {
    const rec = await runAstrologyCalculation({ date: "1995-06-14", time: "09:30" });
    expect(rec.engine_version).toBe("1.0.0-rules");
    expect(rec.ephemeris.status).toBe("ephemeris_not_configured");
    expect(rec.ephemeris.positions).toEqual([]);
    expect(rec.ephemeris.lagna_longitude_deg).toBeNull();
    expect(rec.interpretation.astrologer_review_required).toBe(true);
  });
});
