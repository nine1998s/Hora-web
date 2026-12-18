import * as THREE from "three";

export interface ArmillaryRig {
  root: THREE.Group;
  outerMeridian: THREE.Group;
  equatorial: THREE.Group;
  ecliptic: THREE.Group;
  innerColure: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a subtle procedural Thai-inspired filigree & degree-tick canvas texture
 * used as a bump/roughness map on the metallic champagne-gold armillary rings.
 */
function createEngravedGoldTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine border grooves
  ctx.strokeStyle = "#e8e8e8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(512, 8);
  ctx.moveTo(0, 56);
  ctx.lineTo(512, 56);
  ctx.stroke();

  // Degree ticks & alternating Thai diamond motifs
  for (let i = 0; i < 64; i++) {
    const x = i * 8;
    const major = i % 4 === 0;
    ctx.strokeStyle = major ? "#ffffff" : "#b8b8b8";
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, major ? 12 : 16);
    ctx.lineTo(x, major ? 52 : 26);
    ctx.stroke();

    if (major) {
      // Subtle diamond / lotus-bud motif in center band
      ctx.fillStyle = "#f2f2f2";
      ctx.beginPath();
      ctx.moveTo(x + 16, 22);
      ctx.lineTo(x + 22, 32);
      ctx.lineTo(x + 16, 42);
      ctx.lineTo(x + 10, 32);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

/**
 * Builds the interlocking metallic champagne-gold & antique-gold armillary rings.
 */
export function createArmillaryRings(segments = 96): ArmillaryRig {
  const root = new THREE.Group();
  const bumpTex = createEngravedGoldTexture();

  const goldPrimary = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#D6B66C"),
    metalness: 0.88,
    roughness: 0.24,
    bumpMap: bumpTex,
    bumpScale: 0.015,
    emissive: new THREE.Color("#3A2B10"),
    emissiveIntensity: 0.25,
  });

  const goldAntique = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#B89554"),
    metalness: 0.85,
    roughness: 0.32,
    bumpMap: bumpTex,
    bumpScale: 0.012,
    emissive: new THREE.Color("#2B1F0A"),
    emissiveIntensity: 0.2,
  });

  const goldHighlight = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#F3E2B3"),
    metalness: 0.92,
    roughness: 0.16,
    emissive: new THREE.Color("#D6B66C"),
    emissiveIntensity: 0.35,
  });

  const geometries: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // 1. Outer Meridian Ring (double banded)
  const outerMeridian = new THREE.Group();
  const outerMainGeo = track(new THREE.TorusGeometry(2.35, 0.052, 16, segments));
  const outerTrimA = track(new THREE.TorusGeometry(2.44, 0.014, 10, segments));
  const outerTrimB = track(new THREE.TorusGeometry(2.26, 0.014, 10, segments));
  outerMeridian.add(
    new THREE.Mesh(outerMainGeo, goldPrimary),
    new THREE.Mesh(outerTrimA, goldAntique),
    new THREE.Mesh(outerTrimB, goldAntique)
  );

  // Cardinal Thai-inspired finial beads on outer ring
  const beadGeo = track(new THREE.OctahedronGeometry(0.085, 1));
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const bead = new THREE.Mesh(beadGeo, i % 2 === 0 ? goldHighlight : goldPrimary);
    bead.position.set(Math.cos(a) * 2.46, Math.sin(a) * 2.46, 0);
    bead.scale.setScalar(i % 2 === 0 ? 1 : 0.6);
    outerMeridian.add(bead);
  }
  root.add(outerMeridian);

  // 2. Equatorial Ring (tilted wide band)
  const equatorial = new THREE.Group();
  const eqBandGeo = track(new THREE.TorusGeometry(2.08, 0.045, 16, segments));
  const eqWireGeo = track(new THREE.TorusGeometry(2.15, 0.01, 8, segments));
  equatorial.add(
    new THREE.Mesh(eqBandGeo, goldPrimary),
    new THREE.Mesh(eqWireGeo, goldHighlight)
  );
  equatorial.rotation.set(Math.PI / 2 - 0.18, 0.25, 0);
  root.add(equatorial);

  // 3. Ecliptic Band (flat metallic cylinder ring representing zodiac belt)
  const ecliptic = new THREE.Group();
  const ecBandGeo = track(new THREE.CylinderGeometry(1.94, 1.94, 0.16, segments, 1, true));
  const ecMat = goldAntique.clone();
  ecMat.side = THREE.DoubleSide;
  const ecRimGeo = track(new THREE.TorusGeometry(1.94, 0.015, 10, segments));
  const ecRimTop = new THREE.Mesh(ecRimGeo, goldHighlight);
  ecRimTop.rotation.x = Math.PI / 2;
  ecRimTop.position.y = 0.08;
  const ecRimBot = ecRimTop.clone();
  ecRimBot.position.y = -0.08;
  ecliptic.add(new THREE.Mesh(ecBandGeo, ecMat), ecRimTop, ecRimBot);
  // 12 subtle division pins around ecliptic
  const pinGeo = track(new THREE.SphereGeometry(0.032, 8, 8));
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const pin = new THREE.Mesh(pinGeo, goldHighlight);
    pin.position.set(Math.cos(a) * 1.96, 0, Math.sin(a) * 1.96);
    ecliptic.add(pin);
  }
  ecliptic.rotation.set(0.42, 0.1, -0.22);
  root.add(ecliptic);

  // 4. Inner Colure Ring (delicate orbital wireframes)
  const innerColure = new THREE.Group();
  const colGeo = track(new THREE.TorusGeometry(1.66, 0.02, 12, segments));
  const colA = new THREE.Mesh(colGeo, goldPrimary);
  const colB = new THREE.Mesh(colGeo, goldAntique);
  colB.rotation.y = Math.PI / 2;
  innerColure.add(colA, colB);
  innerColure.rotation.set(0.3, -0.4, 0.5);
  root.add(innerColure);

  // 5. Delicate central polar axis needle
  const axisGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 4.9, 8));
  const axis = new THREE.Mesh(axisGeo, goldAntique);
  outerMeridian.add(axis);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    goldPrimary.dispose();
    goldAntique.dispose();
    goldHighlight.dispose();
    ecMat.dispose();
    bumpTex?.dispose();
  };

  return { root, outerMeridian, equatorial, ecliptic, innerColure, dispose };
}
