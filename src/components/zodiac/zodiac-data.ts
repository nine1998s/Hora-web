/**
 * Deterministic 12-Zodiac Dataset for the ARMKANGHORA 3D Celestial Sphere.
 *
 * NOTE ON COORDINATES:
 * `stars` are documented, deterministic 2D illustrative constellation layouts
 * normalized roughly to [-1, 1] × [-1, 1] (with a slight depth z offset and
 * visual magnitude weight `mag` in [0.6, 1.35]), then projected cleanly onto
 * the interior of the celestial sphere. They are artistic/illustrative visual
 * geometries for storytelling — NOT scientifically precise J2000 astrometric
 * coordinates.
 */

export interface ZodiacStar {
  x: number;
  y: number;
  z: number;
  mag: number; // relative visual size/brightness
}

export interface ZodiacSign {
  id: string;
  index: number;
  name_th: string;
  name_en: string;
  symbol: string;
  element_th: string;
  element_en: string;
  description_th: string;
  description_en: string;
  /** Target Euler rotation [x, y, z] in radians for the outer armillary assembly */
  ringRotation: [number, number, number];
  /** Target Euler rotation [x, y, z] in radians for the inner ecliptic ring */
  eclipticRotation: [number, number, number];
  /** Target Euler rotation [x, y, z] in radians for the inner star globe */
  globeRotation: [number, number, number];
  /** Deterministic illustrative star positions */
  stars: ZodiacStar[];
  /** Index pairs into `stars` defining constellation lines */
  connections: [number, number][];
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: "aries",
    index: 0,
    name_th: "เมษ",
    name_en: "Aries",
    symbol: "♈",
    element_th: "ธาตุไฟ",
    element_en: "Fire",
    description_th: "จุดเริ่มต้นแห่งจักรราศี พลังแห่งความริเริ่มและความกล้าหาญ",
    description_en: "The spark of the zodiac — initiative, vitality, and quiet courage.",
    ringRotation: [0.22, 0.0, 0.14],
    eclipticRotation: [0.52, 0.18, -0.2],
    globeRotation: [0.05, 0.0, 0.0],
    stars: [
      { x: -0.72, y: 0.28, z: 0.12, mag: 0.85 },
      { x: -0.18, y: 0.42, z: 0.22, mag: 1.3 }, // Hamal
      { x: 0.28, y: 0.18, z: 0.18, mag: 1.1 },  // Sheratan
      { x: 0.56, y: -0.08, z: 0.08, mag: 0.8 },
      { x: 0.72, y: -0.42, z: -0.04, mag: 0.7 },
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    id: "taurus",
    index: 1,
    name_th: "พฤษภ",
    name_en: "Taurus",
    symbol: "♉",
    element_th: "ธาตุดิน",
    element_en: "Earth",
    description_th: "ความมั่นคง ความอดทน และรากฐานอันสง่างาม",
    description_en: "Steadfastness, grounded patience, and enduring craft.",
    ringRotation: [-0.18, 0.52, 0.24],
    eclipticRotation: [0.35, -0.45, 0.3],
    globeRotation: [-0.08, 0.45, 0.05],
    stars: [
      { x: -0.78, y: 0.62, z: 0.05, mag: 1.05 }, // Elnath
      { x: -0.32, y: 0.26, z: 0.16, mag: 0.9 },
      { x: -0.02, y: 0.02, z: 0.24, mag: 1.35 }, // Aldebaran
      { x: -0.24, y: -0.22, z: 0.18, mag: 0.85 },
      { x: -0.74, y: -0.32, z: 0.04, mag: 0.8 },
      { x: 0.36, y: -0.18, z: 0.12, mag: 0.9 },
      { x: 0.72, y: -0.42, z: 0.0, mag: 0.85 },
      { x: 0.42, y: 0.46, z: 0.15, mag: 0.95 }, // Pleiades marker
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [2, 7]],
  },
  {
    id: "gemini",
    index: 2,
    name_th: "เมถุน",
    name_en: "Gemini",
    symbol: "♊",
    element_th: "ธาตุลม",
    element_en: "Air",
    description_th: "ปัญญา การสื่อสาร และความยืดหยุ่นทางความคิด",
    description_en: "Curiosity, articulation, and agile duality of mind.",
    ringRotation: [0.34, 1.04, -0.18],
    eclipticRotation: [-0.4, 0.65, 0.22],
    globeRotation: [0.1, 0.9, -0.04],
    stars: [
      { x: -0.34, y: 0.72, z: 0.18, mag: 1.25 }, // Castor
      { x: 0.22, y: 0.66, z: 0.2, mag: 1.3 },   // Pollux
      { x: -0.42, y: 0.22, z: 0.12, mag: 0.85 },
      { x: 0.16, y: 0.18, z: 0.14, mag: 0.9 },
      { x: -0.5, y: -0.32, z: 0.06, mag: 0.8 },
      { x: 0.1, y: -0.36, z: 0.08, mag: 1.05 }, // Alhena
      { x: -0.68, y: -0.68, z: -0.02, mag: 0.75 },
      { x: 0.34, y: -0.68, z: -0.02, mag: 0.8 },
    ],
    connections: [[0, 1], [0, 2], [2, 4], [4, 6], [1, 3], [3, 5], [5, 7], [2, 3]],
  },
  {
    id: "cancer",
    index: 3,
    name_th: "กรกฎ",
    name_en: "Cancer",
    symbol: "♋",
    element_th: "ธาตุน้ำ",
    element_en: "Water",
    description_th: "ความอ่อนโยน สัญชาตญาณ และการปกป้องดูแล",
    description_en: "Intuition, nurturing depth, and quiet sanctuary.",
    ringRotation: [-0.28, 1.57, 0.15],
    eclipticRotation: [0.48, 0.2, 0.5],
    globeRotation: [-0.06, 1.35, 0.06],
    stars: [
      { x: 0.0, y: 0.72, z: 0.12, mag: 0.85 },
      { x: 0.04, y: 0.18, z: 0.24, mag: 1.2 },  // Praesepe / Asellus
      { x: 0.02, y: -0.18, z: 0.2, mag: 0.95 },
      { x: -0.58, y: -0.62, z: 0.04, mag: 1.1 }, // Altarf
      { x: 0.56, y: -0.54, z: 0.06, mag: 0.9 },  // Acubens
    ],
    connections: [[0, 1], [1, 2], [2, 3], [2, 4]],
  },
  {
    id: "leo",
    index: 4,
    name_th: "สิงห์",
    name_en: "Leo",
    symbol: "♌",
    element_th: "ธาตุไฟ",
    element_en: "Fire",
    description_th: "ความสง่างาม ภาวะผู้นำ และความเปล่งประกายจากภายใน",
    description_en: "Noble radiance, creative leadership, and warm dignity.",
    ringRotation: [0.16, 2.09, -0.26],
    eclipticRotation: [-0.32, -0.58, 0.18],
    globeRotation: [0.08, 1.8, -0.05],
    stars: [
      { x: -0.52, y: 0.68, z: 0.08, mag: 0.8 },
      { x: -0.72, y: 0.42, z: 0.1, mag: 0.95 },
      { x: -0.48, y: 0.18, z: 0.16, mag: 1.1 },  // Algieba
      { x: -0.32, y: -0.12, z: 0.2, mag: 0.9 },
      { x: -0.52, y: -0.48, z: 0.24, mag: 1.35 }, // Regulus
      { x: 0.18, y: 0.08, z: 0.18, mag: 1.05 },  // Zosma
      { x: 0.14, y: -0.36, z: 0.16, mag: 0.9 },
      { x: 0.78, y: -0.18, z: 0.12, mag: 1.25 }, // Denebola
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 7], [7, 5], [5, 2], [5, 6]],
  },
  {
    id: "virgo",
    index: 5,
    name_th: "กันย์",
    name_en: "Virgo",
    symbol: "♍",
    element_th: "ธาตุดิน",
    element_en: "Earth",
    description_th: "ความประณีต การวิเคราะห์ และความสมดุลในรายละเอียด",
    description_en: "Refinement, discernment, and serene devotion to clarity.",
    ringRotation: [-0.22, 2.61, 0.2],
    eclipticRotation: [0.42, 0.72, -0.35],
    globeRotation: [-0.04, 2.25, 0.04],
    stars: [
      { x: -0.76, y: 0.14, z: 0.06, mag: 0.85 },
      { x: -0.38, y: 0.22, z: 0.14, mag: 0.9 },
      { x: -0.16, y: 0.62, z: 0.1, mag: 0.95 }, // Vindemiatrix
      { x: 0.02, y: 0.06, z: 0.2, mag: 1.05 },  // Porrima
      { x: 0.42, y: 0.18, z: 0.14, mag: 0.9 },
      { x: 0.72, y: 0.34, z: 0.04, mag: 0.8 },
      { x: 0.26, y: -0.46, z: 0.26, mag: 1.35 }, // Spica
      { x: 0.68, y: -0.22, z: 0.1, mag: 0.8 },
    ],
    connections: [[0, 1], [1, 2], [2, 3], [1, 3], [3, 4], [4, 5], [3, 6], [6, 7], [7, 4]],
  },
  {
    id: "libra",
    index: 6,
    name_th: "ตุล",
    name_en: "Libra",
    symbol: "♎",
    element_th: "ธาตุลม",
    element_en: "Air",
    description_th: "ดุลยภาพ ความยุติธรรม และสุนทรียะแห่งความสัมพันธ์",
    description_en: "Equilibrium, grace, and harmonious judgment.",
    ringRotation: [0.28, 3.14, -0.14],
    eclipticRotation: [-0.46, 0.15, 0.42],
    globeRotation: [0.06, 2.7, -0.02],
    stars: [
      { x: 0.0, y: 0.58, z: 0.22, mag: 1.2 },  // Zubeneschamali
      { x: -0.52, y: 0.08, z: 0.18, mag: 1.25 }, // Zubenelgenubi
      { x: 0.52, y: 0.04, z: 0.16, mag: 0.95 },
      { x: 0.32, y: -0.46, z: 0.1, mag: 0.85 },
      { x: -0.34, y: -0.54, z: 0.08, mag: 0.9 },
    ],
    connections: [[0, 1], [0, 2], [1, 2], [2, 3], [1, 4]],
  },
  {
    id: "scorpio",
    index: 7,
    name_th: "พิจิก",
    name_en: "Scorpio",
    symbol: "♏",
    element_th: "ธาตุน้ำ",
    element_en: "Water",
    description_th: "ความลึกซึ้ง การเปลี่ยนแปลง และพลังแห่งการหยั่งรู้",
    description_en: "Depth, transformation, and piercing stillness.",
    ringRotation: [-0.32, 3.66, 0.28],
    eclipticRotation: [0.38, -0.62, -0.25],
    globeRotation: [-0.1, 3.15, 0.06],
    stars: [
      { x: -0.62, y: 0.66, z: 0.08, mag: 0.95 },
      { x: -0.74, y: 0.38, z: 0.12, mag: 1.0 },
      { x: -0.58, y: 0.14, z: 0.14, mag: 0.9 },
      { x: -0.26, y: 0.32, z: 0.24, mag: 1.35 }, // Antares
      { x: -0.02, y: 0.04, z: 0.18, mag: 0.9 },
      { x: 0.06, y: -0.36, z: 0.12, mag: 1.0 },
      { x: 0.32, y: -0.64, z: 0.06, mag: 1.1 },  // Sargas
      { x: 0.64, y: -0.52, z: 0.08, mag: 0.95 },
      { x: 0.72, y: -0.24, z: 0.14, mag: 1.2 },  // Shaula
    ],
    connections: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
  },
  {
    id: "sagittarius",
    index: 8,
    name_th: "ธนู",
    name_en: "Sagittarius",
    symbol: "♐",
    element_th: "ธาตุไฟ",
    element_en: "Fire",
    description_th: "วิสัยทัศน์ อุดมการณ์ และการแสวงหาปัญญา",
    description_en: "Vision, philosophy, and the arrow toward higher wisdom.",
    ringRotation: [0.24, 4.18, -0.22],
    eclipticRotation: [-0.36, 0.54, 0.28],
    globeRotation: [0.05, 3.6, -0.05],
    stars: [
      { x: -0.64, y: -0.04, z: 0.12, mag: 1.05 }, // Spout
      { x: -0.24, y: 0.24, z: 0.2, mag: 1.1 },   // Kaus Media
      { x: -0.18, y: -0.36, z: 0.22, mag: 1.25 }, // Kaus Australis
      { x: 0.06, y: 0.56, z: 0.16, mag: 1.0 },   // Lid top
      { x: 0.32, y: 0.22, z: 0.2, mag: 1.2 },    // Nunki
      { x: 0.28, y: -0.32, z: 0.16, mag: 1.05 }, // Ascella
      { x: 0.68, y: -0.02, z: 0.08, mag: 0.9 },  // Handle
    ],
    connections: [[0, 1], [0, 2], [1, 2], [1, 3], [3, 4], [1, 4], [4, 5], [2, 5], [4, 6], [5, 6]],
  },
  {
    id: "capricorn",
    index: 9,
    name_th: "มังกร",
    name_en: "Capricorn",
    symbol: "♑",
    element_th: "ธาตุดิน",
    element_en: "Earth",
    description_th: "วินัย ความรับผิดชอบ และความสำเร็จที่สั่งสมตามกาลเวลา",
    description_en: "Discipline, mastery, and achievement sculpted by time.",
    ringRotation: [-0.2, 4.71, 0.18],
    eclipticRotation: [0.5, -0.32, 0.24],
    globeRotation: [-0.07, 4.05, 0.04],
    stars: [
      { x: -0.74, y: 0.44, z: 0.1, mag: 1.0 },  // Algedi
      { x: -0.22, y: 0.22, z: 0.18, mag: 0.9 },
      { x: 0.32, y: 0.18, z: 0.16, mag: 0.85 },
      { x: 0.74, y: 0.36, z: 0.14, mag: 1.25 }, // Deneb Algedi
      { x: 0.38, y: -0.28, z: 0.18, mag: 0.95 },
      { x: -0.06, y: -0.52, z: 0.14, mag: 1.05 }, // Omega Cap
      { x: -0.46, y: -0.18, z: 0.16, mag: 0.9 },
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
  },
  {
    id: "aquarius",
    index: 10,
    name_th: "กุมภ์",
    name_en: "Aquarius",
    symbol: "♒",
    element_th: "ธาตุลม",
    element_en: "Air",
    description_th: "ความคิดสร้างสรรค์ มุมมองกว้างไกล และจิตใจอิสระ",
    description_en: "Originality, humanitarian perspective, and clear vision.",
    ringRotation: [0.3, 5.23, -0.2],
    eclipticRotation: [-0.42, 0.48, -0.3],
    globeRotation: [0.06, 4.5, -0.04],
    stars: [
      { x: -0.68, y: 0.48, z: 0.12, mag: 1.15 }, // Sadalsuud
      { x: -0.22, y: 0.56, z: 0.2, mag: 1.2 },   // Sadalmelik
      { x: 0.18, y: 0.32, z: 0.18, mag: 0.95 },  // Water Jar
      { x: -0.06, y: 0.14, z: 0.22, mag: 1.0 },
      { x: 0.42, y: 0.18, z: 0.12, mag: 0.85 },
      { x: 0.16, y: -0.22, z: 0.16, mag: 1.05 }, // Skat
      { x: 0.54, y: -0.48, z: 0.06, mag: 0.9 },
      { x: -0.38, y: -0.28, z: 0.12, mag: 0.85 },
    ],
    connections: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [5, 6], [0, 7]],
  },
  {
    id: "pisces",
    index: 11,
    name_th: "มีน",
    name_en: "Pisces",
    symbol: "♓",
    element_th: "ธาตุน้ำ",
    element_en: "Water",
    description_th: "ความเมตตา จินตนาการ และการเชื่อมโยงทางจิตวิญญาณ",
    description_en: "Compassion, poetic intuition, and timeless serenity.",
    ringRotation: [-0.24, 5.75, 0.16],
    eclipticRotation: [0.44, -0.48, 0.36],
    globeRotation: [-0.05, 4.95, 0.03],
    stars: [
      { x: -0.68, y: 0.22, z: 0.1, mag: 0.9 },  // Circlet
      { x: -0.52, y: 0.42, z: 0.12, mag: 0.85 },
      { x: -0.32, y: 0.24, z: 0.14, mag: 0.9 },
      { x: -0.48, y: 0.04, z: 0.14, mag: 0.85 },
      { x: -0.04, y: -0.18, z: 0.18, mag: 0.9 },
      { x: 0.32, y: -0.48, z: 0.24, mag: 1.25 }, // Alrescha (knot)
      { x: 0.56, y: -0.06, z: 0.16, mag: 0.9 },
      { x: 0.68, y: 0.38, z: 0.1, mag: 1.0 },
      { x: 0.52, y: 0.58, z: 0.08, mag: 0.85 },
    ],
    connections: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 6]],
  },
];

export const DEFAULT_ARMILLARY_ROTATION: [number, number, number] = [0.22, 0.35, 0.12];

export interface ZodiacCameraFocus {
  centroid: [number, number, number];
  /** Deterministic subtle lateral/vertical camera approach offset (radians/world units) */
  angleOffset: [number, number];
  /** Target constellation scale after Phase C expansion */
  constellationScale: number;
  /** Subtle master sphere prominence multiplier */
  sphereScaleMultiplier: number;
}

/** Deterministic centroid of a sign's illustrative constellation stars */
export function getZodiacCentroid(sign: ZodiacSign): [number, number, number] {
  if (sign.stars.length === 0) return [0, 0, 0.18];
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (const st of sign.stars) {
    sx += st.x;
    sy += st.y;
    sz += st.z;
  }
  const n = sign.stars.length;
  return [sx / n, sy / n, sz / n + 0.18];
}

/**
 * Computes a deterministic, restrained camera focus & expansion target for a zodiac sign.
 * Adds a gentle unique angular offset per sign index so consecutive zodiac transitions
 * sweep smoothly through 3D space without clipping the armillary sphere.
 */
export function getZodiacCameraFocus(sign: ZodiacSign): ZodiacCameraFocus {
  const centroid = getZodiacCentroid(sign);
  const theta = (sign.index / 12) * Math.PI * 2;
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const angleOffset: [number, number] = [
    clamp(Math.cos(theta) * 0.28 + centroid[0] * 0.24, -0.48, 0.48),
    clamp(Math.sin(theta) * 0.2 + centroid[1] * 0.22, -0.34, 0.34),
  ];
  return {
    centroid,
    angleOffset,
    constellationScale: 1.28,
    sphereScaleMultiplier: 1.07,
  };
}
