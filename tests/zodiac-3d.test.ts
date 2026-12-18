import { describe, expect, it } from "vitest";
import { ZODIAC_SIGNS } from "@/components/zodiac/zodiac-data";
import { createArmillaryRings } from "@/components/zodiac/ArmillaryRings";
import { createConstellationLayer } from "@/components/zodiac/ConstellationLayer";
import { ZodiacTransitionController } from "@/components/zodiac/ZodiacTransitionController";

describe("3D Interactive Zodiac Data & Transition Controller", () => {
  it("contains all 12 unique zodiac signs with valid deterministic coordinates & edges", () => {
    expect(ZODIAC_SIGNS).toHaveLength(12);
    const ids = new Set(ZODIAC_SIGNS.map((z) => z.id));
    expect(ids.size).toBe(12);

    for (const sign of ZODIAC_SIGNS) {
      expect(sign.name_th.length).toBeGreaterThan(0);
      expect(sign.name_en.length).toBeGreaterThan(0);
      expect(sign.symbol.length).toBeGreaterThan(0);
      expect(sign.stars.length).toBeGreaterThanOrEqual(4);
      expect(sign.connections.length).toBeGreaterThanOrEqual(3);
      for (const [a, b] of sign.connections) {
        expect(a).toBeGreaterThanOrEqual(0);
        expect(a).toBeLessThan(sign.stars.length);
        expect(b).toBeGreaterThanOrEqual(0);
        expect(b).toBeLessThan(sign.stars.length);
      }
      expect(sign.ringRotation).toHaveLength(3);
      expect(sign.eclipticRotation).toHaveLength(3);
      expect(sign.globeRotation).toHaveLength(3);
    }
  });

  it("handles rapid clicks without conflict and honors the latest selection", () => {
    const rings = createArmillaryRings(16);
    const constellation = createConstellationLayer(true);
    const controller = new ZodiacTransitionController(rings, constellation);

    // Rapidly fire all 12 signs sequentially
    for (const sign of ZODIAC_SIGNS) {
      controller.transitionTo(sign, false);
    }
    expect(controller.activeSignId).toBe("pisces");
    expect(controller.sequence).toBe(12);

    // Reduced-motion immediately loads the selected sign
    controller.transitionTo(ZODIAC_SIGNS[4], true); // Leo
    expect(controller.activeSignId).toBe("leo");
    expect(constellation.activeStarCount).toBe(ZODIAC_SIGNS[4].stars.length);

    // Reset clears active sign
    controller.transitionTo(null, true);
    expect(controller.activeSignId).toBeNull();

    controller.dispose();
    rings.dispose();
    constellation.dispose();
  });
});
