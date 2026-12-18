import * as THREE from "three";
import type { ZodiacSign } from "./zodiac-data";

const MAX_STARS = 12;
const MAX_SEGMENTS = 16;

export interface ConstellationRig {
  globe: THREE.Group;
  constellationGroup: THREE.Group;
  starMeshes: THREE.Mesh[];
  starHalos: THREE.Sprite[];
  starMaterials: THREE.MeshBasicMaterial[];
  haloMaterials: THREE.SpriteMaterial[];
  lineGeometry: THREE.BufferGeometry;
  lineMaterial: THREE.LineBasicMaterial;
  glowSprite: THREE.Sprite;
  glowMaterial: THREE.SpriteMaterial;
  activeStarCount: number;
  activeSegmentCount: number;
  loadZodiac: (sign: ZodiacSign) => void;
  setLineProgress: (progress: number) => void;
  setAllOpacity: (opacity: number) => void;
  setStarScaleFactor: (factor: number, haloFactor?: number) => void;
  dispose: () => void;
}

function createGlowTexture(inner: string, mid: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.28, mid);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/** Deterministic PRNG (mulberry32) so background stars never jump randomly across renders */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createConstellationLayer(isMobile: boolean): ConstellationRig {
  const globe = new THREE.Group();
  const constellationGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Subtle deep-navy translucent celestial globe atmosphere
  const sphereGeo = new THREE.SphereGeometry(1.56, isMobile ? 24 : 40, isMobile ? 24 : 40);
  const sphereMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#131E38"),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  geometries.push(sphereGeo);
  materials.push(sphereMat);
  globe.add(new THREE.Mesh(sphereGeo, sphereMat));

  // Faint internal wireframe latitude/longitude sphere
  const wireGeo = new THREE.SphereGeometry(1.57, 18, 12);
  const wireMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#D6B66C"),
    wireframe: true,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
  });
  geometries.push(wireGeo);
  materials.push(wireMat);
  globe.add(new THREE.Mesh(wireGeo, wireMat));

  // 2. Deterministic instanced background starfield
  const starCount = isMobile ? 220 : 480;
  const bgStarGeo = new THREE.SphereGeometry(0.014, 6, 6);
  const bgStarMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#F5F0E6"),
    transparent: true,
    opacity: 0.55,
  });
  geometries.push(bgStarGeo);
  materials.push(bgStarMat);

  const instanced = new THREE.InstancedMesh(bgStarGeo, bgStarMat, starCount);
  const rand = mulberry32(20261218);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < starCount; i++) {
    const u = rand();
    const v = rand();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);
    // Cluster most stars inside the sphere, some drifting slightly outside
    const r = i < starCount * 0.72 ? 0.35 + rand() * 1.15 : 1.7 + rand() * 1.4;
    dummy.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi)
    );
    const s = 0.45 + rand() * 1.25;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    instanced.setMatrixAt(i, dummy.matrix);
  }
  instanced.instanceMatrix.needsUpdate = true;
  globe.add(instanced);

  // 3. Soft radial glow textures
  const starHaloTex = createGlowTexture("rgba(255,246,218,0.95)", "rgba(214,182,108,0.45)");
  const auraTex = createGlowTexture("rgba(214,182,108,0.28)", "rgba(214,182,108,0.06)");

  const glowMaterial = new THREE.SpriteMaterial({
    map: auraTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(glowMaterial);
  const glowSprite = new THREE.Sprite(glowMaterial);
  glowSprite.scale.set(2.9, 2.9, 1);
  constellationGroup.add(glowSprite);

  // 4. Pooled constellation star meshes + additive halos
  const cStarGeo = new THREE.SphereGeometry(0.052, 12, 12);
  geometries.push(cStarGeo);
  const starMeshes: THREE.Mesh[] = [];
  const starHalos: THREE.Sprite[] = [];
  const starMaterials: THREE.MeshBasicMaterial[] = [];
  const haloMaterials: THREE.SpriteMaterial[] = [];

  for (let i = 0; i < MAX_STARS; i++) {
    const sm = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#FFF6DC"),
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(cStarGeo, sm);
    mesh.visible = false;

    const hm = new THREE.SpriteMaterial({
      map: starHaloTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(hm);
    halo.visible = false;

    starMeshes.push(mesh);
    starHalos.push(halo);
    starMaterials.push(sm);
    haloMaterials.push(hm);
    materials.push(sm, hm);
    constellationGroup.add(mesh, halo);
  }

  // 5. Progressive connecting constellation lines (LineSegments)
  const positions = new Float32Array(MAX_SEGMENTS * 2 * 3);
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  lineGeometry.setDrawRange(0, 0);
  geometries.push(lineGeometry);

  const lineMaterial = new THREE.LineBasicMaterial({
    color: new THREE.Color("#E8CF92"),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(lineMaterial);
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  constellationGroup.add(lines);

  // Store endpoints for smooth partial-segment drawing
  let fullSegments: Array<[THREE.Vector3, THREE.Vector3]> = [];

  const rig: ConstellationRig = {
    globe,
    constellationGroup,
    starMeshes,
    starHalos,
    starMaterials,
    haloMaterials,
    lineGeometry,
    lineMaterial,
    glowSprite,
    glowMaterial,
    activeStarCount: 0,
    activeSegmentCount: 0,
    loadZodiac(sign: ZodiacSign) {
      const scale = 1.05;
      const pts: THREE.Vector3[] = sign.stars.slice(0, MAX_STARS).map((st) => {
        // Place slightly forward in Z inside the sphere for crisp camera readability
        return new THREE.Vector3(st.x * scale, st.y * scale, st.z * scale + 0.18);
      });

      rig.activeStarCount = pts.length;
      for (let i = 0; i < MAX_STARS; i++) {
        if (i < pts.length) {
          const mag = sign.stars[i].mag;
          starMeshes[i].position.copy(pts[i]);
          starMeshes[i].scale.setScalar(mag);
          starMeshes[i].userData.baseMag = mag;
          starMeshes[i].visible = true;

          starHalos[i].position.copy(pts[i]);
          starHalos[i].scale.setScalar(0.38 * mag);
          starHalos[i].userData.baseScale = 0.38 * mag;
          starHalos[i].visible = true;
        } else {
          starMeshes[i].visible = false;
          starHalos[i].visible = false;
          starMaterials[i].opacity = 0;
          haloMaterials[i].opacity = 0;
        }
      }

      fullSegments = sign.connections
        .slice(0, MAX_SEGMENTS)
        .filter(([a, b]) => a < pts.length && b < pts.length)
        .map(([a, b]) => [pts[a].clone(), pts[b].clone()]);
      rig.activeSegmentCount = fullSegments.length;
      rig.setLineProgress(0);
    },
    setLineProgress(progress: number) {
      const clamped = Math.max(0, Math.min(1, progress));
      const total = fullSegments.length;
      if (total === 0 || clamped === 0) {
        lineGeometry.setDrawRange(0, 0);
        return;
      }
      const attr = lineGeometry.getAttribute("position") as THREE.BufferAttribute;
      const scaled = clamped * total;
      const activeVerts = Math.min(total, Math.ceil(scaled)) * 2;
      for (let i = 0; i < total; i++) {
        const segP = Math.max(0, Math.min(1, scaled - i));
        const [a, b] = fullSegments[i];
        attr.setXYZ(i * 2, a.x, a.y, a.z);
        attr.setXYZ(
          i * 2 + 1,
          a.x + (b.x - a.x) * segP,
          a.y + (b.y - a.y) * segP,
          a.z + (b.z - a.z) * segP
        );
      }
      attr.needsUpdate = true;
      lineGeometry.setDrawRange(0, activeVerts);
    },
    setAllOpacity(opacity: number) {
      for (let i = 0; i < rig.activeStarCount; i++) {
        starMaterials[i].opacity = opacity;
        haloMaterials[i].opacity = opacity * 0.9;
      }
      lineMaterial.opacity = opacity * 0.85;
      glowMaterial.opacity = opacity * 0.7;
    },
    setStarScaleFactor(factor: number, haloFactor = factor) {
      for (let i = 0; i < rig.activeStarCount; i++) {
        const baseMag = (starMeshes[i].userData.baseMag as number | undefined) ?? 1;
        const baseHalo = (starHalos[i].userData.baseScale as number | undefined) ?? 0.38;
        starMeshes[i].scale.setScalar(baseMag * factor);
        starHalos[i].scale.setScalar(baseHalo * haloFactor);
      }
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      starHaloTex?.dispose();
      auraTex?.dispose();
    },
  };

  return rig;
}
