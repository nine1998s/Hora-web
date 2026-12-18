import gsap from "gsap";
import type * as THREE from "three";
import type { ArmillaryRig } from "./ArmillaryRings";
import type { ConstellationRig } from "./ConstellationLayer";
import {
  DEFAULT_ARMILLARY_ROTATION,
  getZodiacCameraFocus,
  type ZodiacSign,
} from "./zodiac-data";

export interface CameraFraming {
  basePos: [number, number, number];
  baseTarget: [number, number, number];
  sphereCenter: [number, number, number];
  baseSphereScale: number;
  /** Distance (world units) camera moves closer on zodiac selection */
  zoomDepth: number;
  /** How much the camera glides horizontally toward the sphere center (0..1) */
  focusWeightX: number;
}

export interface CameraZoomRig {
  position: THREE.Vector3;
  target: THREE.Vector3;
  sphereScale: THREE.Vector3;
  getFraming: () => CameraFraming;
}

/**
 * Coordinates the 4-phase cinematic GSAP zoom-in timeline (~1.75s) when switching zodiac signs:
 * - Phase A (0.00–0.20s): Fade previous constellation & prepare new constellation geometry.
 * - Phase B (0.16–0.85s): Smooth camera position/target zoom & armillary ring alignment.
 * - Phase C (0.48–1.28s): Constellation group scale-up, progressive star brightness/size & line draw.
 * - Phase D (1.15–1.75s): Gentle camera settle & golden glow reveal into refined idle state.
 *
 * Kills any in-flight timeline so rapid clicks never conflict — latest always wins,
 * and camera interpolates smoothly from its current pose without abrupt resets.
 */
export class ZodiacTransitionController {
  private timeline: gsap.core.Timeline | null = null;
  private transitionSeq = 0;
  private currentSign: ZodiacSign | null = null;

  constructor(
    private readonly rings: ArmillaryRig,
    private readonly constellation: ConstellationRig,
    private readonly cameraRig?: CameraZoomRig
  ) {}

  get activeSignId(): string | null {
    return this.currentSign?.id ?? null;
  }

  get sequence(): number {
    return this.transitionSeq;
  }

  private cancelActive() {
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }
  }

  private computeZoomPose(sign: ZodiacSign, framing: CameraFraming) {
    const focus = getZodiacCameraFocus(sign);
    const [bx, by, bz] = framing.basePos;
    const [btx, bty, btz] = framing.baseTarget;
    const [sx, sy] = framing.sphereCenter;
    const [cx, cy] = focus.centroid;
    const [ax, ay] = focus.angleOffset;

    // Keep safe minimum Z distance (> 4.2) so the ~2.1-radius armillary sphere never clips
    const targetZ = Math.max(4.4, bz - framing.zoomDepth);
    const pos: [number, number, number] = [
      bx + sx * framing.focusWeightX + ax,
      by + sy * 0.25 + ay,
      targetZ,
    ];
    const target: [number, number, number] = [
      btx + sx * Math.min(0.65, framing.focusWeightX + 0.14) + cx * 0.28,
      bty + sy * 0.35 + cy * 0.24,
      btz + 0.18,
    ];
    return { pos, target, focus };
  }

  /** Re-syncs camera & sphere scale smoothly when the viewport resizes */
  syncFraming() {
    if (!this.cameraRig) return;
    const framing = this.cameraRig.getFraming();
    if (!this.currentSign) {
      if (!this.timeline || !this.timeline.isActive()) {
        this.cameraRig.position.set(...framing.basePos);
        this.cameraRig.target.set(...framing.baseTarget);
        this.cameraRig.sphereScale.setScalar(framing.baseSphereScale);
      }
      return;
    }
    const { pos, target, focus } = this.computeZoomPose(this.currentSign, framing);
    if (!this.timeline || !this.timeline.isActive()) {
      this.cameraRig.position.set(pos[0], pos[1], pos[2] + 0.12);
      this.cameraRig.target.set(...target);
      this.cameraRig.sphereScale.setScalar(
        framing.baseSphereScale * focus.sphereScaleMultiplier
      );
    }
  }

  transitionTo(sign: ZodiacSign | null, reducedMotion = false) {
    this.cancelActive();
    const seq = ++this.transitionSeq;
    this.currentSign = sign;
    const framing = this.cameraRig?.getFraming();

    if (!sign) {
      // Reset to default idle camera & orientation
      if (reducedMotion) {
        this.constellation.setAllOpacity(0);
        this.constellation.constellationGroup.scale.setScalar(1);
        this.rings.outerMeridian.rotation.set(...DEFAULT_ARMILLARY_ROTATION);
        if (this.cameraRig && framing) {
          this.cameraRig.position.set(...framing.basePos);
          this.cameraRig.target.set(...framing.baseTarget);
          this.cameraRig.sphereScale.setScalar(framing.baseSphereScale);
        }
        return;
      }

      const tl = gsap.timeline();
      this.timeline = tl;
      tl.to(this.constellation.lineMaterial, { opacity: 0, duration: 0.28 }, 0);
      tl.to(this.constellation.glowMaterial, { opacity: 0, duration: 0.28 }, 0);
      tl.to(this.constellation.starMaterials, { opacity: 0, duration: 0.24 }, 0);
      tl.to(this.constellation.haloMaterials, { opacity: 0, duration: 0.24 }, 0);
      tl.to(
        this.constellation.constellationGroup.scale,
        { x: 0.88, y: 0.88, z: 0.88, duration: 0.35, ease: "power2.out" },
        0
      );
      tl.to(
        this.rings.outerMeridian.rotation,
        {
          x: DEFAULT_ARMILLARY_ROTATION[0],
          y: DEFAULT_ARMILLARY_ROTATION[1],
          z: DEFAULT_ARMILLARY_ROTATION[2],
          duration: 1.0,
          ease: "power3.inOut",
        },
        0
      );
      if (this.cameraRig && framing) {
        tl.to(
          this.cameraRig.position,
          {
            x: framing.basePos[0],
            y: framing.basePos[1],
            z: framing.basePos[2],
            duration: 1.05,
            ease: "power3.inOut",
          },
          0
        );
        tl.to(
          this.cameraRig.target,
          {
            x: framing.baseTarget[0],
            y: framing.baseTarget[1],
            z: framing.baseTarget[2],
            duration: 1.05,
            ease: "power3.inOut",
          },
          0
        );
        tl.to(
          this.cameraRig.sphereScale,
          {
            x: framing.baseSphereScale,
            y: framing.baseSphereScale,
            z: framing.baseSphereScale,
            duration: 1.0,
            ease: "power3.inOut",
          },
          0
        );
      }
      return;
    }

    const pose = framing ? this.computeZoomPose(sign, framing) : null;
    const focus = pose?.focus ?? getZodiacCameraFocus(sign);

    // Reduced-motion: snap cleanly with zero spinning, zoom motion, or flashing
    if (reducedMotion) {
      this.constellation.loadZodiac(sign);
      this.constellation.constellationGroup.scale.setScalar(focus.constellationScale);
      this.constellation.setStarScaleFactor(1.15, 1.25);
      this.constellation.setLineProgress(1);
      this.constellation.setAllOpacity(1);
      this.rings.outerMeridian.rotation.set(...sign.ringRotation);
      this.rings.ecliptic.rotation.set(...sign.eclipticRotation);
      this.constellation.globe.rotation.set(...sign.globeRotation);
      if (this.cameraRig && pose && framing) {
        this.cameraRig.position.set(pose.pos[0], pose.pos[1], pose.pos[2] + 0.12);
        this.cameraRig.target.set(...pose.target);
        this.cameraRig.sphereScale.setScalar(
          framing.baseSphereScale * focus.sphereScaleMultiplier
        );
      }
      return;
    }

    const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
    this.timeline = tl;

    // ------------------------------------------------------------------------
    // PHASE A — ZODIAC SELECTION & FADE (0.00–0.20s)
    // ------------------------------------------------------------------------
    tl.to(this.constellation.lineMaterial, { opacity: 0, duration: 0.18, ease: "power2.out" }, 0);
    tl.to(this.constellation.glowMaterial, { opacity: 0, duration: 0.2, ease: "power2.out" }, 0);
    tl.to(this.constellation.starMaterials, { opacity: 0, duration: 0.18, ease: "power2.out" }, 0);
    tl.to(this.constellation.haloMaterials, { opacity: 0, duration: 0.18, ease: "power2.out" }, 0);
    tl.to(
      this.constellation.constellationGroup.scale,
      { x: 0.92, y: 0.92, z: 0.92, duration: 0.19, ease: "power2.in" },
      0
    );

    // Prepare new constellation geometry once previous stars have faded
    tl.call(
      () => {
        if (seq !== this.transitionSeq) return;
        this.constellation.loadZodiac(sign);
        this.constellation.constellationGroup.scale.setScalar(0.76);
        this.constellation.setStarScaleFactor(0.55, 0.5);
        this.constellation.lineMaterial.opacity = 0.88;
      },
      undefined,
      0.2
    );

    // ------------------------------------------------------------------------
    // PHASE B — CAMERA MOVEMENT & RING ALIGNMENT (0.16–0.88s)
    // Smoothly glides from current pose (no abrupt jump back to default).
    // ------------------------------------------------------------------------
    if (this.cameraRig && pose && framing) {
      tl.to(
        this.cameraRig.position,
        {
          x: pose.pos[0],
          y: pose.pos[1],
          z: pose.pos[2],
          duration: 0.72,
          ease: "power3.inOut",
        },
        0.16
      );
      tl.to(
        this.cameraRig.target,
        {
          x: pose.target[0],
          y: pose.target[1],
          z: pose.target[2],
          duration: 0.74,
          ease: "power3.inOut",
        },
        0.16
      );
      const targetScale = framing.baseSphereScale * focus.sphereScaleMultiplier;
      tl.to(
        this.cameraRig.sphereScale,
        {
          x: targetScale,
          y: targetScale,
          z: targetScale,
          duration: 0.78,
          ease: "power2.inOut",
        },
        0.18
      );
    }

    tl.to(
      this.rings.outerMeridian.rotation,
      {
        x: sign.ringRotation[0],
        y: sign.ringRotation[1],
        z: sign.ringRotation[2],
        duration: 0.96,
        ease: "power3.inOut",
      },
      0.14
    );
    tl.to(
      this.rings.ecliptic.rotation,
      {
        x: sign.eclipticRotation[0],
        y: sign.eclipticRotation[1],
        z: sign.eclipticRotation[2],
        duration: 1.04,
        ease: "power3.inOut",
      },
      0.16
    );
    tl.to(
      this.rings.equatorial.rotation,
      {
        z: sign.ringRotation[1] * 0.4,
        duration: 1.0,
        ease: "power2.inOut",
      },
      0.16
    );
    tl.to(
      this.constellation.globe.rotation,
      {
        x: sign.globeRotation[0],
        y: sign.globeRotation[1],
        z: sign.globeRotation[2],
        duration: 0.92,
        ease: "power2.inOut",
      },
      0.18
    );

    // ------------------------------------------------------------------------
    // PHASE C — CONSTELLATION EXPANSION (0.48–1.28s)
    // Scale up constellation group, brighten & enlarge stars, draw lines.
    // ------------------------------------------------------------------------
    tl.fromTo(
      this.constellation.constellationGroup.scale,
      { x: 0.76, y: 0.76, z: 0.76 },
      {
        x: focus.constellationScale,
        y: focus.constellationScale,
        z: focus.constellationScale,
        duration: 0.76,
        ease: "power2.out",
      },
      0.48
    );

    const count = sign.stars.length;
    const perStarDelay = count > 1 ? 0.46 / count : 0;
    for (let i = 0; i < count; i++) {
      const startAt = 0.48 + i * perStarDelay;
      const baseMag = sign.stars[i].mag;
      const baseHalo = 0.38 * baseMag;

      tl.fromTo(
        this.constellation.starMaterials[i],
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: "power2.out" },
        startAt
      );
      tl.fromTo(
        this.constellation.haloMaterials[i],
        { opacity: 0 },
        { opacity: 0.95, duration: 0.34, ease: "power2.out" },
        startAt
      );
      tl.fromTo(
        this.constellation.starMeshes[i].scale,
        { x: baseMag * 0.55, y: baseMag * 0.55, z: baseMag * 0.55 },
        { x: baseMag * 1.18, y: baseMag * 1.18, z: baseMag * 1.18, duration: 0.38, ease: "power2.out" },
        startAt
      );
      tl.fromTo(
        this.constellation.starHalos[i].scale,
        { x: baseHalo * 0.5, y: baseHalo * 0.5, z: baseHalo * 0.5 },
        { x: baseHalo * 1.32, y: baseHalo * 1.32, z: baseHalo * 1.32, duration: 0.42, ease: "power2.out" },
        startAt
      );
    }

    const lineProxy = { p: 0 };
    tl.to(
      lineProxy,
      {
        p: 1,
        duration: 0.64,
        ease: "power2.inOut",
        onUpdate: () => {
          if (seq === this.transitionSeq) {
            this.constellation.setLineProgress(lineProxy.p);
          }
        },
      },
      0.66
    );

    // ------------------------------------------------------------------------
    // PHASE D — FINAL REVEAL & SETTLE (1.15–1.75s)
    // ------------------------------------------------------------------------
    if (this.cameraRig && pose) {
      tl.to(
        this.cameraRig.position,
        {
          z: pose.pos[2] + 0.12,
          duration: 0.56,
          ease: "power2.out",
        },
        1.16
      );
    }
    tl.to(
      this.constellation.glowMaterial,
      { opacity: 0.76, duration: 0.55, ease: "power2.out" },
      1.15
    );
  }

  dispose() {
    this.cancelActive();
  }
}
