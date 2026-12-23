"use client";

import { useMemo } from "react";
import { HOUSES_META, PLANETS_META, ZODIAC_SIGNS_META } from "../constants";
import type { ChartSnapshot, PlanetCode, PlanetPosition } from "../types";
import { CX, CY, WHEEL_SIZE, describeSectorPath, isTangentialFlipped, polar, tangentialTextRotation } from "./wheel-math";
import type { WheelSelection } from "./WheelInspectorPanel";
import type { WheelMode } from "./ThaiHoroscopeWheel";

/** Preserve authentic Thai typography: Charm Bold (700) for numerals, TH SarabunPSK / Sarabun for labels */
const FONT_NUMERAL = "var(--font-charm), serif";
const FONT_LABEL = "var(--font-sarabun), 'TH SarabunPSK', sans-serif";

const R_OUTER = 342;
const R_RING_OUT = 286;
const R_RING_IN = 280;
const HALF = 60;
const S = Math.sqrt(R_RING_IN * R_RING_IN - HALF * HALF);
const D = R_RING_IN / Math.SQRT2;

/** Celestial Midnight Navy & Champagne Gold palette harmonized with the Observatory */
const GOLD_BRIGHT = "#F0D898";
const GOLD = "#D6B66C";
const GOLD_MUTED = "#B89554";
const IVORY = "#FFF8E7";

/** Subtle deterministic starfield matching the celestial observatory */
const CLASSIC_STARS = Array.from({ length: 56 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 74.7) * 43758.5453;
  const f = (n: number) => n - Math.floor(n);
  return {
    x: f(s1) * WHEEL_SIZE,
    y: f(s2) * WHEEL_SIZE,
    r: 0.6 + f(s3) * 1.35,
    o: 0.16 + f(s1 + s2) * 0.42,
  };
});

interface Pt {
  x: number;
  y: number;
}

const OUTER_PTS: Pt[] = [
  { x: CX + HALF, y: CY - S }, // P0: Pisces/Aries
  { x: CX - HALF, y: CY - S }, // P1: Aries/Taurus
  { x: CX - D, y: CY - D },    // P2: Taurus/Gemini
  { x: CX - S, y: CY - HALF }, // P3: Gemini/Cancer
  { x: CX - S, y: CY + HALF }, // P4: Cancer/Leo
  { x: CX - D, y: CY + D },    // P5: Leo/Virgo
  { x: CX - HALF, y: CY + S }, // P6: Virgo/Libra
  { x: CX + HALF, y: CY + S }, // P7: Libra/Scorpio
  { x: CX + D, y: CY + D },    // P8: Scorpio/Sagittarius
  { x: CX + S, y: CY + HALF }, // P9: Sagittarius/Capricorn
  { x: CX + S, y: CY - HALF }, // P10: Capricorn/Aquarius
  { x: CX + D, y: CY - D },    // P11: Aquarius/Pisces
];

const TR: Pt = { x: CX + HALF, y: CY - HALF };
const TL: Pt = { x: CX - HALF, y: CY - HALF };
const BL: Pt = { x: CX - HALF, y: CY + HALF };
const BR: Pt = { x: CX + HALF, y: CY + HALF };

/** Exact traditional Thai square-in-circle 12-cell SVG path (Aries = 0 at top, CCW) */
function classicCellPath(signIndex: number): string {
  const pA = OUTER_PTS[signIndex];
  const pB = OUTER_PTS[(signIndex + 1) % 12];
  const f = (p: Pt) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  const arc = `A ${R_RING_IN} ${R_RING_IN} 0 0 0 ${f(pB)}`;
  switch (signIndex) {
    case 0: return `M ${f(TR)} L ${f(pA)} ${arc} L ${f(TL)} Z`;
    case 1: return `M ${f(TL)} L ${f(pA)} ${arc} Z`;
    case 2: return `M ${f(TL)} L ${f(pA)} ${arc} Z`;
    case 3: return `M ${f(TL)} L ${f(pA)} ${arc} L ${f(BL)} Z`;
    case 4: return `M ${f(BL)} L ${f(pA)} ${arc} Z`;
    case 5: return `M ${f(BL)} L ${f(pA)} ${arc} Z`;
    case 6: return `M ${f(BL)} L ${f(pA)} ${arc} L ${f(BR)} Z`;
    case 7: return `M ${f(BR)} L ${f(pA)} ${arc} Z`;
    case 8: return `M ${f(BR)} L ${f(pA)} ${arc} Z`;
    case 9: return `M ${f(BR)} L ${f(pA)} ${arc} L ${f(TR)} Z`;
    case 10: return `M ${f(TR)} L ${f(pA)} ${arc} Z`;
    default: return `M ${f(TR)} L ${f(pA)} ${arc} Z`;
  }
}

/** Visual center of each of the 12 classic cells for laying out planetary numerals */
const CELL_CENTERS: Pt[] = [
  { x: CX, y: CY - 170 },       // 0 Aries
  { x: CX - 110, y: CY - 196 }, // 1 Taurus
  { x: CX - 196, y: CY - 110 }, // 2 Gemini
  { x: CX - 170, y: CY },       // 3 Cancer
  { x: CX - 196, y: CY + 110 }, // 4 Leo
  { x: CX - 110, y: CY + 196 }, // 5 Virgo
  { x: CX, y: CY + 170 },       // 6 Libra
  { x: CX + 110, y: CY + 196 }, // 7 Scorpio
  { x: CX + 196, y: CY + 110 }, // 8 Sagittarius
  { x: CX + 170, y: CY },       // 9 Capricorn
  { x: CX + 196, y: CY - 110 }, // 10 Aquarius
  { x: CX + 110, y: CY - 196 }, // 11 Pisces
];

function getSignForMode(p: PlanetPosition, mode: WheelMode): number {
  switch (mode) {
    case "navamsa": return p.navamsa_sign;
    case "drekkana": return p.drekkana_sign;
    case "dasamsa": return p.dasamsa_sign;
    default: return p.sign_index;
  }
}

export function ClassicThaiWheelLayers({
  natal,
  transit,
  mode,
  ascSign,
  focusedSignIndex,
  focusedPlanetCode,
  selection,
  showTransit,
  isEn,
  modeLabel,
  onSelect,
}: {
  natal: ChartSnapshot;
  transit: ChartSnapshot | null;
  mode: WheelMode;
  ascSign: number | null;
  focusedSignIndex: number | null;
  focusedPlanetCode: PlanetCode | null;
  selection: WheelSelection;
  showTransit: boolean;
  isEn: boolean;
  modeLabel: string;
  onSelect: (next: WheelSelection) => void;
}) {
  const asc = natal.ascendant;

  const natalBySign = useMemo(() => {
    const map: PlanetPosition[][] = Array.from({ length: 12 }, () => []);
    for (const p of natal.planets) {
      map[getSignForMode(p, mode)].push(p);
    }
    return map;
  }, [natal.planets, mode]);

  const transitBySign = useMemo(() => {
    const map: PlanetPosition[][] = Array.from({ length: 12 }, () => []);
    if (!transit || !showTransit) return map;
    for (const p of transit.planets) {
      map[getSignForMode(p, mode)].push(p);
    }
    return map;
  }, [transit, showTransit, mode]);

  return (
    <>
      <defs>
        <radialGradient id="classicCelestialBg" cx="50%" cy="48%" r="56%">
          <stop offset="0%" stopColor="#1B2B4B" />
          <stop offset="58%" stopColor="#111A30" />
          <stop offset="100%" stopColor="#0A1020" />
        </radialGradient>
        <radialGradient id="classicDiscBg" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#1A2847" />
          <stop offset="70%" stopColor="#121C34" />
          <stop offset="100%" stopColor="#0D1528" />
        </radialGradient>
        <radialGradient id="classicActiveCelestial" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#D6B66C" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#B89554" stopOpacity="0.09" />
        </radialGradient>
        <radialGradient id="classicHubBg" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#1E2F52" />
          <stop offset="100%" stopColor="#0E172B" />
        </radialGradient>
      </defs>

      {/* Celestial starry midnight navy backdrop */}
      <rect width={WHEEL_SIZE} height={WHEEL_SIZE} fill="url(#classicCelestialBg)" />
      <circle cx={CX} cy={CY} r={366} fill="none" stroke={GOLD} strokeOpacity={0.08} strokeWidth={1} />
      <circle cx={CX} cy={CY} r={352} fill="none" stroke="#7CC4FA" strokeOpacity={0.09} strokeWidth={0.8} strokeDasharray="2 6" />
      {CLASSIC_STARS.map((st, i) => (
        <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#F5F0E6" opacity={st.o} />
      ))}

      {/* Outer celestial bezel & champagne gold rims */}
      <circle cx={CX} cy={CY} r={R_OUTER + 5} fill="#0B1222" stroke={GOLD_MUTED} strokeWidth={1.4} strokeOpacity={0.75} />
      <circle cx={CX} cy={CY} r={R_OUTER} fill="url(#classicDiscBg)" stroke="url(#goldBezel)" strokeWidth={2.6} />

      {/* Outer ring: 12 zodiac + house label segments (TH Sarabun) */}
      <g id="classic-outer-ring" style={{ fontFamily: FONT_LABEL }}>
        {ZODIAC_SIGNS_META.map((sign) => {
          const start = sign.index * 30;
          const end = start + 30;
          const mid = start + 15;
          const isSel = focusedSignIndex === sign.index;
          const isAsc = ascSign === sign.index;
          const houseNum = ascSign !== null ? ((sign.index - ascSign + 12) % 12) + 1 : null;
          const flipDir = isTangentialFlipped(mid) ? -1 : 1;
          const rMid = (R_RING_OUT + R_OUTER) / 2;
          const labelPt = polar(rMid + 6 * flipDir, mid);
          const subPt = polar(rMid - 9 * flipDir, mid);
          const rot = tangentialTextRotation(mid);
          return (
            <g
              key={`c-ring-${sign.index}`}
              data-wheel-interactive="true"
              role="button"
              tabIndex={0}
              aria-label={`${sign.th} ${sign.en}`}
              aria-pressed={selection.kind === "zodiac" && selection.signIndex === sign.index}
              onClick={() => onSelect({ kind: "zodiac", signIndex: sign.index })}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect({ kind: "zodiac", signIndex: sign.index });
                }
              }}
              className="cursor-pointer outline-none"
            >
              <path
                d={describeSectorPath(R_RING_OUT, R_OUTER, start, end)}
                fill={isSel ? "url(#classicActiveCelestial)" : isAsc ? "rgba(214,182,108,0.10)" : "#131F3A"}
                fillOpacity={isSel ? 1 : 0.72}
                stroke={GOLD}
                strokeWidth={isSel ? 1.6 : 1.0}
                strokeOpacity={isSel ? 0.95 : 0.55}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                fill={isSel || isAsc ? GOLD_BRIGHT : IVORY}
                fontSize={14}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${rot} ${labelPt.x} ${labelPt.y})`}
                pointerEvents="none"
              >
                {isEn ? sign.en.slice(0, 3).toUpperCase() : sign.th}
              </text>
              {houseNum && (
                <text
                  x={subPt.x}
                  y={subPt.y}
                  fill={isSel ? IVORY : GOLD}
                  fontSize={10.5}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${rot} ${subPt.x} ${subPt.y})`}
                  opacity={0.85}
                  pointerEvents="none"
                >
                  {HOUSES_META[houseNum - 1].th}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Double inner champagne gold ring border */}
      <circle cx={CX} cy={CY} r={R_RING_OUT} fill="none" stroke="url(#goldBezel)" strokeWidth={2.0} />
      <circle cx={CX} cy={CY} r={R_RING_IN} fill="url(#classicDiscBg)" stroke={GOLD} strokeWidth={1.3} strokeOpacity={0.85} />

      {/* 12 Traditional Thai Square-in-Circle Cells */}
      <g id="classic-12-cells">
        {ZODIAC_SIGNS_META.map((sign) => {
          const isSel = focusedSignIndex === sign.index;
          const isAsc = ascSign === sign.index;
          const planets = natalBySign[sign.index];
          const transits = transitBySign[sign.index];
          const center = CELL_CENTERS[sign.index];

          // Build clean 2-column grid of items inside the cell (custom ลั + Charm Bold planets)
          const totalItems = (isAsc ? 1 : 0) + planets.length;
          const cols = totalItems <= 2 ? totalItems : totalItems <= 4 ? 2 : 3;
          const rows = Math.max(1, Math.ceil(totalItems / Math.max(1, cols)));

          return (
            <g key={`c-cell-${sign.index}`}>
              <path
                d={classicCellPath(sign.index)}
                fill={isSel ? "url(#classicActiveCelestial)" : isAsc ? "rgba(214,182,108,0.06)" : "transparent"}
                stroke={GOLD}
                strokeWidth={isSel ? 2.1 : 1.35}
                strokeOpacity={isSel ? 0.95 : 0.62}
                data-wheel-interactive="true"
                role="button"
                tabIndex={0}
                aria-label={`${sign.th} ${sign.en}`}
                onClick={() => onSelect({ kind: "zodiac", signIndex: sign.index })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect({ kind: "zodiac", signIndex: sign.index });
                  }
                }}
                className="cursor-pointer outline-none"
              />

              {/* Custom Crimson ลั glyph on refined warm-ivory celestial medallion */}
              {isAsc && (() => {
                const idx = 0;
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const x = center.x + (col - (cols - 1) / 2) * 34;
                const y = center.y + (row - (rows - 1) / 2) * 36;
                return (
                  <g
                    data-wheel-interactive="true"
                    role="button"
                    tabIndex={0}
                    aria-label={isEn ? "Ascendant" : "ลัคนา"}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect({ kind: "ascendant" });
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <circle
                      cx={x}
                      cy={y}
                      r={16}
                      fill="#F5F0E6"
                      stroke={GOLD}
                      strokeWidth={1.6}
                      filter="url(#softGoldGlow)"
                    />
                    <image
                      href="/images/astrology/lagna-glyph.png"
                      x={x - 11.5}
                      y={y - 11.5}
                      width={23}
                      height={23}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>
                );
              })()}

              {/* Natal planets in Charm Bold (700) luminous celestial style */}
              {planets.map((p, pIdx) => {
                const idx = (isAsc ? 1 : 0) + pIdx;
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const x = center.x + (col - (cols - 1) / 2) * 34;
                const y = center.y + (row - (rows - 1) / 2) * 36;
                const isFocused = focusedPlanetCode === p.code;
                const meta = PLANETS_META[p.code];
                return (
                  <g
                    key={p.code}
                    data-wheel-interactive="true"
                    data-planet-code={p.code}
                    role="button"
                    tabIndex={0}
                    aria-label={`${p.name_th} ${p.name_en} ${p.dms.short}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect({ kind: "planet", code: p.code });
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {isFocused && (
                      <circle
                        cx={x}
                        cy={y}
                        r={17}
                        fill="rgba(214,182,108,0.22)"
                        stroke={meta.color}
                        strokeWidth={1.6}
                        filter="url(#softGoldGlow)"
                      />
                    )}
                    <text
                      x={x}
                      y={y + 2}
                      fill={isFocused ? GOLD_BRIGHT : IVORY}
                      fontFamily={FONT_NUMERAL}
                      fontSize={totalItems > 4 ? 23 : 28}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {p.thai_numeral}
                    </text>
                    {p.is_retrograde && (
                      <text
                        x={x + 12}
                        y={y - 10}
                        fill="#F59E0B"
                        fontFamily={FONT_LABEL}
                        fontSize={9.5}
                        fontWeight={700}
                      >
                        พ
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Optional Transit planets in celestial sky blue */}
              {transits.length > 0 && (
                <text
                  x={center.x}
                  y={center.y + rows * 17 + 14}
                  fill="#7CC4FA"
                  fontFamily={FONT_NUMERAL}
                  fontSize={16}
                  fontWeight={700}
                  textAnchor="middle"
                  letterSpacing={2}
                  pointerEvents="none"
                >
                  {transits.map((t) => t.thai_numeral).join(" ")}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Center Square (TH SarabunPSK Bold in Midnight Navy & Champagne Gold) */}
      <g id="classic-center-square" style={{ fontFamily: FONT_LABEL }}>
        <rect
          x={CX - HALF}
          y={CY - HALF}
          width={HALF * 2}
          height={HALF * 2}
          fill="url(#classicHubBg)"
          stroke="url(#goldBezel)"
          strokeWidth={2.4}
        />
        <rect
          x={CX - HALF + 5}
          y={CY - HALF + 5}
          width={HALF * 2 - 10}
          height={HALF * 2 - 10}
          fill="none"
          stroke={GOLD}
          strokeWidth={0.8}
          strokeOpacity={0.45}
        />
        <text x={CX} y={CY - 22} fill={GOLD} fontSize={14} fontWeight={700} textAnchor="middle">
          {modeLabel}
        </text>
        <text x={CX} y={CY + 4} fill={IVORY} fontSize={20} fontWeight={700} textAnchor="middle">
          {asc ? asc.dms.short : "—"}
        </text>
        <text x={CX} y={CY + 28} fill="#C9B990" fontSize={13} fontWeight={700} textAnchor="middle">
          {asc
            ? isEn
              ? ZODIAC_SIGNS_META[asc.sign_index].en
              : `ลัคนา${ZODIAC_SIGNS_META[asc.sign_index].th}`
            : isEn
              ? "No Asc"
              : "ไม่ระบุเวลา"}
        </text>
      </g>
    </>
  );
}
