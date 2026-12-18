import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  ZODIAC_SIGNS,
  getZodiacCameraFocus,
} from "@/components/zodiac/zodiac-data";
import { createArmillaryRings } from "@/components/zodiac/ArmillaryRings";
import { createConstellationLayer } from "@/components/zodiac/ConstellationLayer";
import {
  ZodiacTransitionController,
  type CameraFraming,
} from "@/components/zodiac/ZodiacTransitionController";

const DESKTOP_FRAMING: CameraFraming = {
  basePos: [0, 0, 8.6],
  baseTarget: [0, 0, 0],
  sphereCenter: [2.15, 0.08, 0],
  baseSphereScale: 1.06,
  zoomDepth: 1.9,
  focusWeightX: 0.34,
};

describe("3D Interactive Zodiac Data & Cinematic Zoom Controller", () => {
  it("contains all 12 unique zodiac signs with valid deterministic coordinates & focus targets", () => {
    expect(ZODIAC_SIGNS).toHaveLength(12);
    const ids = new Set(ZODIAC_SIGNS.map((z) => z.id));
    expect(ids.size).toBe(12);

    const focusKeys = new Set<string>();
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

      const focus = getZodiacCameraFocus(sign);
      expect(focus.constellationScale).toBeGreaterThan(1.1);
      expect(focus.sphereScaleMultiplier).toBeGreaterThan(1);
      focusKeys.add(focus.angleOffset.map((n) => n.toFixed(3)).join(","));
    }
    expect(focusKeys.size).toBe(12);
  });

  it("zooms camera smoothly toward every zodiac without clipping and resets cleanly", () => {
    const rings = createArmillaryRings(16);
    const constellation = createConstellationLayer(true);
    const position = new THREE.Vector3(...DESKTOP_FRAMING.basePos);
    const target = new THREE.Vector3(...DESKTOP_FRAMING.baseTarget);
    const sphereScale = new THREE.Vector3().setScalar(DESKTOP_FRAMING.baseSphereScale);

    const controller = new ZodiacTransitionController(rings, constellation, {
      position,
      target,
      sphereScale,
      getFraming: () => DESKTOP_FRAMING,
    });

    for (const sign of ZODIAC_SIGNS) {
      controller.transitionTo(sign, true);
      expect(controller.activeSignId).toBe(sign.id);
      expect(constellation.activeStarCount).toBe(sign.stars.length);
      expect(constellation.constellationGroup.scale.x).toBeGreaterThan(1.1);
      // Camera moved noticeably closer without clipping the ~2.1-radius sphere
      expect(position.z).toBeLessThan(DESKTOP_FRAMING.basePos[2] - 1.0);
      expect(position.z).toBeGreaterThanOrEqual(4.4);
      // Camera target shifted toward the right-side sphere & constellation
      expect(target.x).toBeGreaterThan(0.5);
      expect(sphereScale.x).toBeGreaterThan(DESKTOP_FRAMING.baseSphereScale);
    }

    // Reset restores exact base framing
    controller.transitionTo(null, true);
    expect(controller.activeSignId).toBeNull();
    expect(position.z).toBeCloseTo(DESKTOP_FRAMING.basePos[2], 3);
    expect(target.x).toBeCloseTo(0, 3);
    expect(sphereScale.x).toBeCloseTo(DESKTOP_FRAMING.baseSphereScale, 3);

    controller.dispose();
    rings.dispose();
    constellation.dispose();
  });

  it("handles rapid clicks without conflict and honors the latest selection", () => {
    const rings = createArmillaryRings(16);
    const constellation = createConstellationLayer(true);
    const position = new THREE.Vector3(...DESKTOP_FRAMING.basePos);
    const target = new THREE.Vector3(...DESKTOP_FRAMING.baseTarget);
    const sphereScale = new THREE.Vector3().setScalar(DESKTOP_FRAMING.baseSphereScale);

    let framing = DESKTOP_FRAMING;
    const controller = new ZodiacTransitionController(rings, constellation, {
      position,
      target,
      sphereScale,
      getFraming: () => framing,
    });

    // Rapidly fire all 12 signs sequentially (animated mode)
    for (const sign of ZODIAC_SIGNS) {
      controller.transitionTo(sign, false);
    }
    expect(controller.activeSignId).toBe("pisces");
    expect(controller.sequence).toBe(12);

    // Resize framing sync updates cleanly when idle after reset
    controller.transitionTo(null, true);
    framing = { ...DESKTOP_FRAMING, basePos: [0, 0, 11.4], baseSphereScale: 0.84 };
    controller.syncFraming();
    expect(position.z).toBeCloseTo(11.4, 3);
    expect(sphereScale.x).toBeCloseTo(0.84, 3);

    controller.dispose();
    rings.dispose();
    constellation.dispose();
  });
});
