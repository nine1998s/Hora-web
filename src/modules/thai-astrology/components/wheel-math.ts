/**
 * Pure geometry, collision-avoidance, and bounded camera math for the
 * ARMKANGHORA Interactive Horoscope Observatory SVG wheel.
 * All coordinates are derived from actual calculated ecliptic longitudes;
 * visual spreading never mutates input planet/house data.
 */

export const WHEEL_SIZE = 760;
export const CX = WHEEL_SIZE / 2; // 380
export const CY = WHEEL_SIZE / 2; // 380

export const MIN_ZOOM = 1.0;
export const MAX_ZOOM = 3.6;
export const ZOOM_STEP = 1.38;

/** Concentric ring radii (in SVG viewBox units) */
export const RADII = {
  outerBezel: 334,
  degreeOuter: 326,
  degreeInner: 310,
  zodiacOuter: 310,
  zodiacInner: 268,
  nakshatraOuter: 268,
  nakshatraInner: 230,
  padaInner: 214,
  triyangOuter: 214,
  triyangInner: 194,
  houseOuter: 194,
  houseInner: 170,
  transitOrbit: 156,
  natalOrbit: 132,
  aspectRing: 114,
  hubOuter: 72,
  hubInner: 56,
} as const;

export type ZoomDetailLevel = "overview" | "medium" | "close";

export interface WheelCameraState {
  scale: number;
  x: number;
  y: number;
}

export const INITIAL_CAMERA: WheelCameraState = { scale: 1, x: 0, y: 0 };

/**
 * Maps ecliptic longitude [0, 360) to SVG radians with Aries (เมษ, 0°–30°)
 * centered at 12 o'clock (-90°), progressing counter-clockwise (traditional Thai wheel).
 */
export function lonToRad(lonDeg: number): number {
  return ((-75 - lonDeg) * Math.PI) / 180;
}

export function polar(r: number, lonDeg: number, cx = CX, cy = CY): { x: number; y: number } {
  const a = lonToRad(lonDeg);
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

/** SVG path for an annular wedge spanning [startLon, endLon] counter-clockwise */
export function describeSectorPath(
  rInner: number,
  rOuter: number,
  startLon: number,
  endLon: number
): string {
  const p1 = polar(rOuter, startLon);
  const p2 = polar(rOuter, endLon);
  const p3 = polar(rInner, endLon);
  const p4 = polar(rInner, startLon);
  const sweepDeg = ((endLon - startLon) % 360 + 360) % 360;
  const largeArc = sweepDeg > 180 ? 1 : 0;
  // Counter-clockwise in SVG screen coords (y-down) uses sweep-flag = 0 for outer arc
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/** Returns true when tangential text at `lonDeg` is flipped 180° (bottom half) to stay upright */
export function isTangentialFlipped(lonDeg: number): boolean {
  let rot = -75 - lonDeg + 90;
  rot = ((rot + 180) % 360 + 360) % 360 - 180;
  return rot > 90 || rot < -90;
}

/** Readable upright rotation angle (in degrees) for tangential text along an arc */
export function tangentialTextRotation(lonDeg: number): number {
  let rot = -75 - lonDeg + 90;
  rot = ((rot + 180) % 360 + 360) % 360 - 180;
  if (rot > 90) rot -= 180;
  else if (rot < -90) rot += 180;
  return rot;
}

export function clampZoom(scale: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, scale));
}

/**
 * Clamps pan offsets (x, y) in SVG transform space `translate(x, y) scale(s)`
 * so the wheel can never drift completely outside the viewport.
 */
export function clampPan(state: WheelCameraState): WheelCameraState {
  const scale = clampZoom(state.scale);
  if (scale <= 1.001) return { scale: 1, x: 0, y: 0 };
  // Allow panning up to keeping the outer bezel comfortably visible inside the viewBox
  const maxOffset = ((scale - 1) * WHEEL_SIZE) / 2 + 40;
  // Note: when scaling around (CX, CY), translate(cx + x, cy + y) scale(s) translate(-cx, -cy)
  return {
    scale,
    x: Math.max(-maxOffset, Math.min(maxOffset, state.x)),
    y: Math.max(-maxOffset, Math.min(maxOffset, state.y)),
  };
}

/**
 * Computes the bounded camera transform that centers a point at (lonDeg, radius)
 * inside the SVG viewport at `targetScale`.
 */
export function computeFocusCamera(
  lonDeg: number,
  radius: number,
  targetScale: number
): WheelCameraState {
  const scale = clampZoom(targetScale);
  const pt = polar(radius, lonDeg);
  const dx = pt.x - CX;
  const dy = pt.y - CY;
  return clampPan({
    scale,
    x: -dx * scale,
    y: -dy * scale,
  });
}

export function getZoomDetailLevel(scale: number): ZoomDetailLevel {
  if (scale >= 2.1) return "close";
  if (scale >= 1.35) return "medium";
  return "overview";
}

export interface AngularItem {
  id: string;
  lon: number;
}

/**
 * Non-mutating angular collision avoidance: returns a new array with `displayLon`
 * gently separated by at least `minGapDeg` while preserving original `lon`.
 */
export function spreadAngularItems<T extends AngularItem>(
  items: readonly T[],
  minGapDeg = 10
): Array<T & { displayLon: number }> {
  if (items.length === 0) return [];
  const sorted = items
    .map((it) => ({ ...it, displayLon: ((it.lon % 360) + 360) % 360 }))
    .sort((a, b) => a.displayLon - b.displayLon);
  if (sorted.length === 1) return sorted;

  for (let pass = 0; pass < 8; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const next = sorted[(i + 1) % sorted.length];
      let diff = next.displayLon - sorted[i].displayLon;
      if (i === sorted.length - 1) diff += 360;
      if (diff < minGapDeg) {
        const push = (minGapDeg - diff) / 2;
        sorted[i].displayLon = (sorted[i].displayLon - push + 360) % 360;
        next.displayLon = (next.displayLon + push) % 360;
      }
    }
  }
  return sorted;
}

/** Builds the SVG transform attribute string centered on (CX, CY) */
export function cameraToSvgTransform(state: WheelCameraState): string {
  return `translate(${(CX + state.x).toFixed(2)} ${(CY + state.y).toFixed(2)}) scale(${state.scale.toFixed(4)}) translate(${-CX} ${-CY})`;
}
