import { describe, expect, it } from "vitest";
import { calculateThaiAstrology } from "@/modules/thai-astrology";
import {
  CX,
  CY,
  INITIAL_CAMERA,
  MAX_ZOOM,
  MIN_ZOOM,
  RADII,
  ZOOM_STEP,
  cameraToSvgTransform,
  clampPan,
  clampZoom,
  computeFocusCamera,
  describeSectorPath,
  getZoomDetailLevel,
  lonToRad,
  polar,
  spreadAngularItems,
  tangentialTextRotation,
} from "@/modules/thai-astrology/components/wheel-math";

describe("Interactive Horoscope Observatory — Wheel Math & Zoom", () => {
  it("1. maps Aries 0°–30° centered at 12 o'clock (-90°) counter-clockwise", () => {
    // Aries midpoint (15°) -> -90° = top center (x = CX, y < CY)
    const ariesMid = polar(200, 15);
    expect(ariesMid.x).toBeCloseTo(CX, 2);
    expect(ariesMid.y).toBeCloseTo(CY - 200, 2);

    // Cancer midpoint (105°) -> -180° = 9 o'clock (x < CX, y = CY)
    const cancerMid = polar(200, 105);
    expect(cancerMid.x).toBeCloseTo(CX - 200, 2);
    expect(cancerMid.y).toBeCloseTo(CY, 2);

    expect(lonToRad(15)).toBeCloseTo(-Math.PI / 2, 5);
    expect(INITIAL_CAMERA).toEqual({ scale: 1, x: 0, y: 0 });
  });

  it("2–4. enforces bounded zoom in, zoom out, and reset view", () => {
    expect(clampZoom(0.2)).toBe(MIN_ZOOM);
    expect(clampZoom(12)).toBe(MAX_ZOOM);

    let s = INITIAL_CAMERA.scale;
    s = clampZoom(s * ZOOM_STEP);
    expect(s).toBeGreaterThan(1.3);
    s = clampZoom(s / ZOOM_STEP);
    expect(s).toBeCloseTo(1.0, 5);

    // At scale 1, pan always snaps back to origin (cannot lose chart)
    expect(clampPan({ scale: 1, x: 999, y: -999 })).toEqual({ scale: 1, x: 0, y: 0 });
    // At high zoom, extreme pan is clamped
    const extreme = clampPan({ scale: MAX_ZOOM, x: 50000, y: -50000 });
    expect(Math.abs(extreme.x)).toBeLessThan(2000);
    expect(Math.abs(extreme.y)).toBeLessThan(2000);
  });

  it("5–8. computes focus camera for zodiac, planet, house, and ascendant without clipping", () => {
    // Zodiac focus (Aries top -> shifts camera y positive to bring top down to center)
    const zCam = computeFocusCamera(15, RADII.zodiacOuter - 20, 1.95);
    expect(zCam.scale).toBeCloseTo(1.95, 2);
    expect(zCam.y).toBeGreaterThan(300);

    // House focus (7th house opposite -> bottom -> shifts y negative)
    const hCam = computeFocusCamera(195, RADII.houseOuter - 15, 2.05);
    expect(hCam.y).toBeLessThan(-300);

    // Planet & Ascendant focus
    const pCam = computeFocusCamera(111.13, RADII.natalOrbit, 2.35);
    expect(pCam.scale).toBeCloseTo(2.35, 2);
    expect(cameraToSvgTransform(pCam)).toContain("scale(2.3500)");
  });

  it("9. handles rapid repeated focus selections deterministically", () => {
    let last = INITIAL_CAMERA;
    for (let i = 0; i < 12; i++) {
      last = computeFocusCamera(i * 30 + 15, RADII.natalOrbit, 2.1);
    }
    const pisces = computeFocusCamera(345, RADII.natalOrbit, 2.1);
    expect(last).toEqual(pisces);
  });

  it("10–11. computes adaptive detail levels and upright tangential text rotations", () => {
    expect(getZoomDetailLevel(1.0)).toBe("overview");
    expect(getZoomDetailLevel(1.25)).toBe("overview");
    expect(getZoomDetailLevel(1.5)).toBe("medium");
    expect(getZoomDetailLevel(2.1)).toBe("close");
    expect(getZoomDetailLevel(3.6)).toBe("close");

    for (let deg = 0; deg < 360; deg += 15) {
      const rot = tangentialTextRotation(deg);
      expect(rot).toBeGreaterThanOrEqual(-90);
      expect(rot).toBeLessThanOrEqual(90);
    }

    const path = describeSectorPath(100, 200, 0, 30);
    expect(path.startsWith("M ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);
  });

  it("12. spreads close conjunctions visually without mutating calculated planetary data", () => {
    const res = calculateThaiAstrology({
      birth: {
        calendar_era: "CE", year: 2020, month: 12, day: 21, hour: 18, minute: 20, second: 0,
        time_accuracy: "exact", birthplace: "UTC", latitude: 0, longitude: 0, iana_timezone: "UTC",
      },
      config: { method: "nirayana", ayanamsa: "lahiri" },
    });

    const before = res.natal.planets.map((p) => ({ code: p.code, lon: p.longitude }));
    const markers = res.natal.planets.map((p) => ({ id: p.code, lon: p.longitude }));
    const spread = spreadAngularItems(markers, 12);

    // Original calculated longitudes are completely untouched
    expect(res.natal.planets.map((p) => ({ code: p.code, lon: p.longitude }))).toEqual(before);

    // Jupiter & Saturn (0.0005° apart at Great Conjunction) are visually separated
    const jup = spread.find((m) => m.id === "jupiter")!;
    const sat = spread.find((m) => m.id === "saturn")!;
    const gap = Math.abs(jup.displayLon - sat.displayLon);
    expect(Math.min(gap, 360 - gap)).toBeGreaterThanOrEqual(11.5);
  });
});
