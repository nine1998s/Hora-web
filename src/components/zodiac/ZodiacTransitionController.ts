import gsap from "gsap";
import type { ArmillaryRig } from "./ArmillaryRings";
import type { ConstellationRig } from "./ConstellationLayer";
import { DEFAULT_ARMILLARY_ROTATION, type ZodiacSign } from "./zodiac-data";

/**
 * Coordinates the 7-phase cinematic GSAP timeline when switching zodiac signs.
 * Kills any in-flight timeline so rapid clicks never conflict — latest wins.
 */
export class ZodiacTransitionController {
  private timeline: gsap.core.Timeline | null = null;
  private transitionSeq = 0;
  private currentSignId: string | null = null;

  constructor(
    private readonly rings: ArmillaryRig,
    private readonly constellation: ConstellationRig
  ) {}

  get activeSignId(): string | null {
    return this.currentSignId;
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

  transitionTo(sign: ZodiacSign | null, reducedMotion = false) {
    this.cancelActive();
    const seq = ++this.transitionSeq;
    this.currentSignId = sign?.id ?? null;

    if (!sign) {
      // Reset to default idle orientation
      if (reducedMotion) {
        this.constellation.setAllOpacity(0);
        this.rings.outerMeridian.rotation.set(...DEFAULT_ARMILLARY_ROTATION);
        return;
      }
      const tl = gsap.timeline();
      this.timeline = tl;
      tl.to(this.constellation.lineMaterial, { opacity: 0, duration: 0.3 }, 0);
      tl.to(this.constellation.glowMaterial, { opacity: 0, duration: 0.3 }, 0);
      tl.to(this.constellation.starMaterials, { opacity: 0, duration: 0.25 }, 0);
      tl.to(this.constellation.haloMaterials, { opacity: 0, duration: 0.25 }, 0);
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
      return;
    }

    // Reduced-motion: snap cleanly with zero spinning/flashing
    if (reducedMotion) {
      this.constellation.loadZodiac(sign);
      this.constellation.setLineProgress(1);
      this.constellation.setAllOpacity(1);
      this.rings.outerMeridian.rotation.set(...sign.ringRotation);
      this.rings.ecliptic.rotation.set(...sign.eclipticRotation);
      this.constellation.globe.rotation.set(...sign.globeRotation);
      return;
    }

    const tl = gsap.timeline({ defaults: { overwrite: "auto" } });
    this.timeline = tl;

    // PHASE 1: Dim current constellation (0.00–0.24s)
    tl.to(this.constellation.lineMaterial, { opacity: 0, duration: 0.22, ease: "power2.out" }, 0);
    tl.to(this.constellation.glowMaterial, { opacity: 0, duration: 0.24, ease: "power2.out" }, 0);
    tl.to(this.constellation.starMaterials, { opacity: 0, duration: 0.2, ease: "power2.out" }, 0);
    tl.to(this.constellation.haloMaterials, { opacity: 0, duration: 0.2, ease: "power2.out" }, 0);

    // PHASE 2: Rotate outer armillary rings smoothly (0.08–1.15s)
    tl.to(
      this.rings.outerMeridian.rotation,
      {
        x: sign.ringRotation[0],
        y: sign.ringRotation[1],
        z: sign.ringRotation[2],
        duration: 1.05,
        ease: "power3.inOut",
      },
      0.08
    );
    tl.to(
      this.rings.ecliptic.rotation,
      {
        x: sign.eclipticRotation[0],
        y: sign.eclipticRotation[1],
        z: sign.eclipticRotation[2],
        duration: 1.15,
        ease: "power3.inOut",
      },
      0.1
    );
    tl.to(
      this.rings.equatorial.rotation,
      {
        z: sign.ringRotation[1] * 0.4,
        duration: 1.1,
        ease: "power2.inOut",
      },
      0.1
    );

    // PHASE 3: Subtly align central celestial globe (0.14–1.05s)
    tl.to(
      this.constellation.globe.rotation,
      {
        x: sign.globeRotation[0],
        y: sign.globeRotation[1],
        z: sign.globeRotation[2],
        duration: 0.95,
        ease: "power2.inOut",
      },
      0.14
    );

    // Swap geometry once previous stars are dimmed
    tl.call(
      () => {
        if (seq !== this.transitionSeq) return;
        this.constellation.loadZodiac(sign);
        this.constellation.lineMaterial.opacity = 0.85;
      },
      undefined,
      0.26
    );

    // PHASE 4: Illuminate new zodiac stars sequentially one by one (0.42–1.15s)
    const count = sign.stars.length;
    const perStarDelay = count > 1 ? 0.5 / count : 0;
    for (let i = 0; i < count; i++) {
      const startAt = 0.42 + i * perStarDelay;
      tl.fromTo(
        this.constellation.starMaterials[i],
        { opacity: 0 },
        { opacity: 1, duration: 0.28, ease: "power2.out" },
        startAt
      );
      tl.fromTo(
        this.constellation.haloMaterials[i],
        { opacity: 0 },
        { opacity: 0.92, duration: 0.34, ease: "power2.out" },
        startAt
      );
    }

    // PHASE 5: Draw connecting constellation lines progressively (0.72–1.38s)
    const lineProxy = { p: 0 };
    tl.to(
      lineProxy,
      {
        p: 1,
        duration: 0.66,
        ease: "power2.inOut",
        onUpdate: () => {
          if (seq === this.transitionSeq) {
            this.constellation.setLineProgress(lineProxy.p);
          }
        },
      },
      0.72
    );

    // PHASE 6: Subtle gold constellation glow settle (1.10–1.55s)
    tl.to(
      this.constellation.glowMaterial,
      { opacity: 0.72, duration: 0.48, ease: "power2.out" },
      1.08
    );
  }

  dispose() {
    this.cancelActive();
  }
}
