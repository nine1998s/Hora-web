"use client";

import { useMemo } from "react";
import { HOUSES_META, ZODIAC_SIGNS_META } from "../constants";
import type { ChartSnapshot, PlanetCode, PlanetPosition } from "../types";
import { CX, CY, WHEEL_SIZE, describeSectorPath, polar, tangentialTextRotation } from "./wheel-math";
import type { WheelSelection } from "./WheelInspectorPanel";
import type { WheelMode } from "./ThaiHoroscopeWheel";

const FONT_NUMERAL = "var(--font-charm), serif";
const FONT_LABEL = "var(--font-sarabun), 'TH SarabunPSK', sans-serif";

const R_OUTER = 342;
const R_RING_OUT = 286;
const R_RING_IN = 280;
const HALF = 60;
const S = Math.sqrt(R_RING_IN * R_RING_IN - HALF * HALF);
const D = R_RING_IN / Math.SQRT2;

const CRIMSON = "#9E2A2B";
const CRIMSON_DEEP = "#7F1D1D";
const INK = "#1C1917";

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
        <radialGradient id="classicParchment" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor="#FBF4E4" />
          <stop offset="70%" stopColor="#F2E6CC" />
          <stop offset="100%" stopColor="#E4D2AF" />
        </radialGradient>
        <radialGradient id="classicActiveCell" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#F2D785" />
          <stop offset="100%" stopColor="#DFB756" />
        </radialGradient>
      </defs>

      {/* Dark matte framing backdrop like reference image 4 */}
      <rect width={WHEEL_SIZE} height={WHEEL_SIZE} fill="#12141A" />

      {/* Outer parchment circle & crimson rims */}
      <circle cx={CX} cy={CY} r={R_OUTER + 6} fill="#1F1915" stroke="#B89554" strokeWidth={1.5} strokeOpacity={0.65} />
      <circle cx={CX} cy={CY} r={R_OUTER} fill="url(#classicParchment)" stroke={CRIMSON} strokeWidth={2.5} />

      {/* Outer ring: 12 zodiac + house label segments */}
      <g id="classic-outer-ring" style={{ fontFamily: FONT_LABEL }}>
        {ZODIAC_SIGNS_META.map((sign) => {
          const start = sign.index * 30;
          const end = start + 30;
          const mid = start + 15;
          const isSel = focusedSignIndex === sign.index;
          const houseNum = ascSign !== null ? ((sign.index - ascSign + 12) % 12) + 1 : null;
          const labelPt = polar((R_RING_OUT + R_OUTER) / 2 + 5, mid);
          const subPt = polar((R_RING_OUT + R_OUTER) / 2 - 11, mid);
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
                fill={isSel ? "url(#classicActiveCell)" : "transparent"}
                stroke={CRIMSON}
                strokeWidth={1.5}
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                fill={CRIMSON_DEEP}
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
                  fill="#6E3B36"
                  fontSize={10.5}
                  fontWeight={400}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${rot} ${subPt.x} ${subPt.y})`}
                  pointerEvents="none"
                >
                  {HOUSES_META[houseNum - 1].th}
                </text>
              )}
            </g>
          );
        })}
      </g>

      {/* Double inner crimson ring border */}
      <circle cx={CX} cy={CY} r={R_RING_OUT} fill="none" stroke={CRIMSON} strokeWidth={2.2} />
      <circle cx={CX} cy={CY} r={R_RING_IN} fill="url(#classicParchment)" stroke={CRIMSON} strokeWidth={1.6} />

      {/* 12 Traditional Thai Square-in-Circle Cells */}
      <g id="classic-12-cells">
        {ZODIAC_SIGNS_META.map((sign) => {
          const isSel = focusedSignIndex === sign.index;
          const isAsc = ascSign === sign.index;
          const planets = natalBySign[sign.index];
          const transits = transitBySign[sign.index];
          const center = CELL_CENTERS[sign.index];

          // Build clean 2-column grid of items inside the cell (custom red ลั + Charm Bold planets)
          const totalItems = (isAsc ? 1 : 0) + planets.length;
          const cols = totalItems <= 2 ? totalItems : totalItems <= 4 ? 2 : 3;
          const rows = Math.max(1, Math.ceil(totalItems / Math.max(1, cols)));

          return (
            <g key={`c-cell-${sign.index}`}>
              <path
                d={classicCellPath(sign.index)}
                fill={isSel ? "url(#classicActiveCell)" : "transparent"}
                stroke={CRIMSON}
                strokeWidth={1.9}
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

              {/* Custom Crimson ลั glyph */}
              {isAsc && (() => {
                const idx = 0;
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const x = center.x + (col - (cols - 1) / 2) * 32;
                const y = center.y + (row - (rows - 1) / 2) * 34;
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
                    <image
                      href="/images/astrology/lagna-glyph.png"
                      x={x - 16}
                      y={y - 16}
                      width={32}
                      height={32}
                      preserveAspectRatio="xMidYMid meet"
                    />
                  </g>
                );
              })()}

              {/* Natal planets in Charm Bold (700) charcoal ink */}
              {planets.map((p, pIdx) => {
                const idx = (isAsc ? 1 : 0) + pIdx;
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const x = center.x + (col - (cols - 1) / 2) * 32;
                const y = center.y + (row - (rows - 1) / 2) * 34;
                const isFocused = focusedPlanetCode === p.code;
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
                      <circle cx={x} cy={y} r={17} fill="rgba(158,42,43,0.16)" stroke={CRIMSON} strokeWidth={1.6} />
                    )}
                    <text
                      x={x}
                      y={y + 2}
                      fill={isFocused ? CRIMSON_DEEP : INK}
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
                        fill={CRIMSON}
                        fontFamily={FONT_LABEL}
                        fontSize={9}
                        fontWeight={700}
                      >
                        พ
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Optional Transit planets in royal ink blue */}
              {transits.length > 0 && (
                <text
                  x={center.x}
                  y={center.y + (rows * 17) + 14}
                  fill="#1E4E8C"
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

      {/* Center Square (TH SarabunPSK Bold style, just like image 4) */}
      <g id="classic-center-square" style={{ fontFamily: FONT_LABEL }}>
        <rect
          x={CX - HALF}
          y={CY - HALF}
          width={HALF * 2}
          height={HALF * 2}
          fill="#EFE0BE"
          stroke={CRIMSON}
          strokeWidth={2.2}
        />
        <text x={CX} y={CY - 22} fill={CRIMSON_DEEP} fontSize={15} fontWeight={700} textAnchor="middle">
          {modeLabel}
        </text>
        <text x={CX} y={CY + 4} fill={CRIMSON_DEEP} fontSize={20} fontWeight={700} textAnchor="middle">
          {asc ? asc.dms.short : "—"}
        </text>
        <text x={CX} y={CY + 28} fill={CRIMSON_DEEP} fontSize={14} fontWeight={700} textAnchor="middle">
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
