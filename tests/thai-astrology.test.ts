import { describe, expect, it } from "vitest";
import {
  ZODIAC_SIGNS_META,
  approxDeltaTSeconds,
  calculateThaiAstrology,
  computeAnthonathiFixed06Lmt,
  computeAstronomicalAscendantTropical,
  computeAyanamsaDeg,
  computeHouses,
  computeTaksa,
  computeVimshottariDasha,
  daysInMonth,
  getChulaSakaratInfo,
  getDasamsaSign,
  getDrekkanaSign,
  getNavamsaSign,
  isLeapYear,
  normalizeAngle360,
  normalizeAngleDiff,
  resolveDateTime,
  toBuddhistYear,
  toDms,
  toGregorianYear,
} from "@/modules/thai-astrology";

describe("ARMKANGHORA Thai Astrology Engine", () => {
  it("converts BE/CE years and validates leap years accurately", () => {
    expect(toGregorianYear(2538, "BE")).toBe(1995);
    expect(toBuddhistYear(2026)).toBe(2569);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
  });

  it("handles historical IANA timezones and DST without assuming Bangkok", () => {
    const bkk = resolveDateTime({
      calendar_era: "CE", year: 2020, month: 6, day: 15, hour: 12, minute: 0, second: 0,
      iana_timezone: "Asia/Bangkok", wednesday_night_rahu: true,
    });
    expect(bkk.utc_offset_minutes).toBe(420);
    expect(bkk.is_dst).toBe(false);
    expect(bkk.utc_iso).toBe("2020-06-15T05:00:00.000Z");

    const nycSummer = resolveDateTime({
      calendar_era: "CE", year: 2020, month: 7, day: 15, hour: 12, minute: 0, second: 0,
      iana_timezone: "America/New_York", wednesday_night_rahu: true,
    });
    expect(nycSummer.utc_offset_minutes).toBe(-240); // EDT
    expect(nycSummer.is_dst).toBe(true);

    const nycWinter = resolveDateTime({
      calendar_era: "CE", year: 2020, month: 1, day: 15, hour: 12, minute: 0, second: 0,
      iana_timezone: "America/New_York", wednesday_night_rahu: true,
    });
    expect(nycWinter.utc_offset_minutes).toBe(-300); // EST
    expect(nycWinter.is_dst).toBe(false);

    const lonSummer = resolveDateTime({
      calendar_era: "CE", year: 1995, month: 7, day: 10, hour: 15, minute: 20, second: 0,
      iana_timezone: "Europe/London", wednesday_night_rahu: true,
    });
    expect(lonSummer.utc_offset_minutes).toBe(60); // BST
    expect(lonSummer.is_dst).toBe(true);
  });

  it("enforces Thai 06:00:01 astrological day boundary and Wednesday-night Rahu", () => {
    const wedNight = resolveDateTime({
      calendar_era: "CE", year: 2026, month: 12, day: 16, hour: 20, minute: 0, second: 0,
      iana_timezone: "Asia/Bangkok", wednesday_night_rahu: true,
    });
    expect(wedNight.astro_weekday).toBe(3); // Wednesday
    expect(wedNight.taksa_day_index).toBe(7); // Rahu (พุธกลางคืน)

    const thuPreDawn = resolveDateTime({
      calendar_era: "CE", year: 2026, month: 12, day: 17, hour: 5, minute: 59, second: 0,
      iana_timezone: "Asia/Bangkok", wednesday_night_rahu: true,
    });
    expect(thuPreDawn.astro_weekday).toBe(3); // still Wednesday
    expect(thuPreDawn.taksa_day_index).toBe(7);
  });

  it("normalizes angles and computes Lahiri Ayanamsa within expected J2000 bounds", () => {
    expect(normalizeAngle360(-30)).toBe(330);
    expect(normalizeAngle360(725)).toBe(5);
    expect(normalizeAngleDiff(359 - 1)).toBe(-2);
    expect(normalizeAngleDiff(1 - 359)).toBe(2);

    const j2000Lahiri = computeAyanamsaDeg("lahiri", 2451545.0);
    expect(j2000Lahiri).toBeCloseTo(23.8531, 3);
    const y2026Lahiri = computeAyanamsaDeg("lahiri", 2461041.5);
    expect(y2026Lahiri).toBeGreaterThan(24.2);
    expect(y2026Lahiri).toBeLessThan(24.25);
    expect(computeAyanamsaDeg("tropical", 2451545.0)).toBe(0);
  });

  it("matches independent Vernal Equinox Sun position (2000-03-20 07:35 UTC ≈ 0° Tropical)", () => {
    const res = calculateThaiAstrology({
      birth: {
        calendar_era: "CE", year: 2000, month: 3, day: 20, hour: 7, minute: 35, second: 0,
        time_accuracy: "exact", birthplace: "Greenwich", latitude: 51.4769, longitude: 0, iana_timezone: "UTC",
      },
      config: { method: "nirayana", ayanamsa: "lahiri", planet_set: "extended_12" },
    });
    const sun = res.natal.planets.find((p) => p.code === "sun")!;
    expect(Math.abs(normalizeAngleDiff(sun.longitude_tropical - 0))).toBeLessThan(0.05);
    expect(Math.abs(normalizeAngleDiff(sun.longitude_sidereal - (360 - 23.856)))).toBeLessThan(0.1);
    expect(res.natal.planets).toHaveLength(12);
    expect(res.natal.houses).toHaveLength(12);
  });

  it("computes spherical Ascendant in correct quadrant (RAMC=0 -> ~90°, RAMC=270 -> ~0°)", () => {
    const asc0 = computeAstronomicalAscendantTropical(0, 0, 0, 23.44);
    expect(Math.abs(normalizeAngleDiff(asc0 - 90))).toBeLessThan(0.1);
    const asc270 = computeAstronomicalAscendantTropical(270, 0, 0, 23.44);
    expect(Math.abs(normalizeAngleDiff(asc270 - 0))).toBeLessThan(0.1);
  });

  it("computes D3, D9, D10 divisional charts accurately", () => {
    expect(getNavamsaSign(0)).toBe(0); // Aries 0° -> Aries
    expect(getNavamsaSign(3 + 19 / 60)).toBe(0); // Aries 3°19' -> Navamsa 1 (Aries)
    expect(getNavamsaSign(3 + 20 / 60)).toBe(1); // Aries 3°20' -> Navamsa 2 (Taurus)
    expect(getNavamsaSign(30)).toBe(9); // Taurus 0° -> Capricorn
    expect(getDrekkanaSign(5)).toBe(0); // Aries 5° -> Aries
    expect(getDrekkanaSign(15)).toBe(4); // Aries 15° -> Leo
    expect(getDrekkanaSign(25)).toBe(8); // Aries 25° -> Sagittarius
    expect(getDasamsaSign(0)).toBe(0); // Aries (odd) -> Aries
    expect(getDasamsaSign(30)).toBe(9); // Taurus (even) -> +8 = 9 (Capricorn)
  });

  it("computes Taksa, Vimshottari Dasha, Suriyayatra, Transit, and reproducibility", () => {
    const taksaSun = computeTaksa(0, 30);
    expect(taksaSun.slots[0].planet_code).toBe("sun");
    expect(taksaSun.slots[7].role_th).toBe("กาลกิณี");
    expect(taksaSun.slots[7].planet_code).toBe("venus");
    expect(taksaSun.maha_taksa_age).toBe(31);

    const dasha = computeVimshottariDasha(0, new Date("2000-01-01T00:00:00Z"), new Date("2002-01-01T00:00:00Z"));
    expect(dasha.periods).toHaveLength(9);
    expect(dasha.periods[0].lord).toBe("ketu");
    const totalYears = dasha.periods.reduce((s, p) => s + p.years, 0);
    expect(totalYears).toBeCloseTo(120, 2);

    const req = {
      birth: {
        calendar_era: "BE" as const, year: 2538, month: 5, day: 15, hour: 9, minute: 30, second: 0,
        time_accuracy: "exact" as const, birthplace: "Bangkok", latitude: 13.7563, longitude: 100.5018, iana_timezone: "Asia/Bangkok",
      },
      transit: {
        calendar_era: "CE" as const, year: 2026, month: 12, day: 18, hour: 12, minute: 0, second: 0,
        location_label: "Bangkok", latitude: 13.7563, longitude: 100.5018, iana_timezone: "Asia/Bangkok",
      },
      config: { method: "suriyayatra" as const, ascendant_method: "thai_antonati_standard" as const },
    };
    const r1 = calculateThaiAstrology(req);
    const r2 = calculateThaiAstrology(req);
    expect(r1.input_hash).toBe(r2.input_hash);
    expect(r1.transit).not.toBeNull();
    // Full 10-planet Suriyayatra (Manda + Sīghra 1–9 + Uranus 0)
    expect(r1.natal.planets).toHaveLength(10);
    expect(r1.natal.ascendant?.lmt_time_str).toBeDefined();
  });

  it("matches MyHora Method 4 Anthonathi Saman (06:00 + LMT) golden examples", () => {
    // 1. Sum of Anthonathi Saman table = 1,440 min (24 hours)
    const totalMin = ZODIAC_SIGNS_META.reduce((s, z) => s + z.antonati_min, 0);
    expect(totalMin).toBe(1440);

    // 2. Bangkok 100.5°E, 10:18, Sun = Libra 10°00' (190°) -> LMT 10:00, Asc = Scorpio 26°40' (236.6667°)
    const bkk = computeAnthonathiFixed06Lmt({
      birthTimeMinutes: 10 * 60 + 18,
      longitudeDeg: 100.5,
      utcOffsetMinutes: 420,
      sunSiderealLon: 190,
    });
    expect(bkk.lmtCorrectionMinutes).toBeCloseTo(-18, 2);
    expect(bkk.lmtTimeStr).toBe("10:00:00");
    expect(bkk.lonSid).toBeCloseTo(210 + 26 + 40 / 60, 3); // พิจิก 26°40'

    // 3. Chiang Mai 98.985°E, 17:40 -> Δ -24.06 min, LMT 17:15:56
    const cnx = computeAnthonathiFixed06Lmt({
      birthTimeMinutes: 17 * 60 + 40,
      longitudeDeg: 98.985,
      utcOffsetMinutes: 420,
      sunSiderealLon: 199,
    });
    expect(cnx.lmtCorrectionMinutes).toBeCloseTo(-24.06, 2);
    expect(cnx.lmtTimeStr).toBe("17:15:56");

    // 4. Pre-06:00 wrap-around (03:00 LMT = 21 hours = 1260 min elapsed after 06:00)
    const preDawn = computeAnthonathiFixed06Lmt({
      birthTimeMinutes: 3 * 60,
      longitudeDeg: 105,
      utcOffsetMinutes: 420,
      sunSiderealLon: 0,
    });
    expect(preDawn.elapsedMinutes).toBe(1260);
    expect(preDawn.lonSid).toBeGreaterThanOrEqual(0);
    expect(preDawn.lonSid).toBeLessThan(360);
  });

  it("regression: matches NASA/Espenak Delta-T (1900–2020) within ±3s and clamps toDms below 30°", () => {
    expect(Math.abs(approxDeltaTSeconds(1900) - -2.7)).toBeLessThan(1.5);
    expect(Math.abs(approxDeltaTSeconds(1950) - 29.1)).toBeLessThan(1.5);
    expect(Math.abs(approxDeltaTSeconds(1970) - 40.2)).toBeLessThan(2.0);
    expect(Math.abs(approxDeltaTSeconds(1986) - 54.9)).toBeLessThan(2.0);
    expect(Math.abs(approxDeltaTSeconds(2000) - 63.8)).toBeLessThan(1.0);
    expect(Math.abs(approxDeltaTSeconds(2020) - 69.4)).toBeLessThan(3.0);

    const edge = toDms(29.99999);
    expect(edge.degrees).toBe(29);
    expect(edge.minutes).toBe(59);
    expect(edge.seconds).toBe(59);
    expect(toDms(0).formatted).toBe(`00° 00' 00"`);
  });

  it("regression: matches independent USNO/almanac events (solstice, Great Conjunction, New Moon, retrograde)", () => {
    // June Solstice 2024-06-20 20:51 UTC -> Sun 90° tropical
    const ss = calculateThaiAstrology({
      birth: { calendar_era: "CE", year: 2024, month: 6, day: 20, hour: 20, minute: 51, second: 0, time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC" },
      config: { method: "nirayana", ayanamsa: "tropical" },
    });
    expect(Math.abs(normalizeAngleDiff(ss.natal.planets.find((p) => p.code === "sun")!.longitude_tropical - 90))).toBeLessThan(0.02);

    // Great Conjunction 2020-12-21 18:20 UTC -> Jupiter & Saturn ~300.48° tropical
    const gc = calculateThaiAstrology({
      birth: { calendar_era: "CE", year: 2020, month: 12, day: 21, hour: 18, minute: 20, second: 0, time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC" },
      config: { method: "nirayana", ayanamsa: "tropical" },
    });
    const jup = gc.natal.planets.find((p) => p.code === "jupiter")!.longitude_tropical;
    const sat = gc.natal.planets.find((p) => p.code === "saturn")!.longitude_tropical;
    expect(Math.abs(normalizeAngleDiff(jup - sat))).toBeLessThan(0.02);
    expect(Math.abs(normalizeAngleDiff(jup - 300.48))).toBeLessThan(0.05);

    // New Moon 2000-01-06 18:14 UTC -> Moon - Sun ≈ 0°
    const nm = calculateThaiAstrology({
      birth: { calendar_era: "CE", year: 2000, month: 1, day: 6, hour: 18, minute: 14, second: 0, time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC" },
      config: { method: "nirayana", ayanamsa: "tropical" },
    });
    const nmDiff = normalizeAngleDiff(
      nm.natal.planets.find((p) => p.code === "moon")!.longitude_tropical -
        nm.natal.planets.find((p) => p.code === "sun")!.longitude_tropical
    );
    expect(Math.abs(nmDiff)).toBeLessThan(0.05);

    // Mercury retrograde 2024-04-15 & Venus retrograde 2025-03-20
    const mr = calculateThaiAstrology({
      birth: { calendar_era: "CE", year: 2024, month: 4, day: 15, hour: 12, minute: 0, second: 0, time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC" },
      config: { method: "nirayana", ayanamsa: "lahiri" },
    });
    expect(mr.natal.planets.find((p) => p.code === "mercury")!.is_retrograde).toBe(true);

    const vr = calculateThaiAstrology({
      birth: { calendar_era: "CE", year: 2025, month: 3, day: 20, hour: 12, minute: 0, second: 0, time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC" },
      config: { method: "nirayana", ayanamsa: "lahiri" },
    });
    expect(vr.natal.planets.find((p) => p.code === "venus")!.is_retrograde).toBe(true);
  });

  it("regression: verifies Lahiri 1956 anchor, Sripati Bhava houses, and Chula Sakarat Harakhun", () => {
    expect(Math.abs(computeAyanamsaDeg("lahiri", 2435553.5) - 23.25)).toBeLessThan(0.02);
    const resolved = resolveDateTime({
      calendar_era: "CE", year: 2026, month: 12, day: 18, hour: 12, minute: 0, second: 0,
      iana_timezone: "Asia/Bangkok", wednesday_night_rahu: true,
    });
    const houses = computeHouses(12.5, "sripati_bhava", resolved, 100.5018, 24.22);
    expect(houses).toHaveLength(12);
    expect(houses[0].house_number).toBe(1);
    expect(houses[11].house_number).toBe(12);
    const cs = getChulaSakaratInfo(2461393.0, 2026);
    expect(cs.chula_sakarat).toBe(1388);
    expect(cs.harakhun).toBe(507224);
  });

  it("regression: matches verified MyHora Suriyayatra benchmark MH-31 (2000-11-04 17:40 ICT, Chiang Mai) within 0°01'", () => {
    const res = calculateThaiAstrology({
      birth: {
        calendar_era: "BE",
        year: 2543,
        month: 11,
        day: 4,
        hour: 17,
        minute: 40,
        second: 0,
        time_accuracy: "exact",
        birthplace: "Chiang Mai",
        latitude: 18.79,
        longitude: 98.9867,
        iana_timezone: "Asia/Bangkok",
      },
      config: {
        method: "suriyayatra",
        ascendant_method: "thai_antonati_standard",
      },
    });
    const expected: Record<string, number> = {
      sun: 180 + 17 + 55 / 60,
      moon: 270 + 22 + 46 / 60,
      mars: 150 + 6 + 13 / 60,
      mercury: 150 + 29 + 1 / 60,
      jupiter: 30 + 16 + 45 / 60,
      venus: 210 + 22 + 42 / 60,
      saturn: 0 + 28 + 45 / 60,
      rahu: 60 + 24 + 12 / 60,
      ketu: 180 + 13 + 40 / 60,
      uranus: 270 + 22 + 10 / 60,
    };
    for (const [code, expLon] of Object.entries(expected)) {
      const p = res.natal.planets.find((x) => x.code === code)!;
      expect(Math.abs(normalizeAngleDiff(p.longitude - expLon))).toBeLessThan(0.02);
    }
    expect(Math.abs(normalizeAngleDiff(res.natal.ascendant!.longitude - (14 + 4 / 60)))).toBeLessThan(0.02);
  });
});
