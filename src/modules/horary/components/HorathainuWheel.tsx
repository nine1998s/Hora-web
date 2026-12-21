"use client";

import { useMemo } from "react";
import {
  getRingLabels,
  toThaiDigits,
  type HoraResult,
  type RingMode,
} from "../../../../hora-engine.mjs";

const SIZE = 560;
const CX = SIZE / 2; // 280
const CY = SIZE / 2; // 280

const R_GOLD_RIM = 266;
const R_OUTER = 259;
const R_RING_OUT = 216;
const R_RING_IN = 211;
const HALF = 48;
const S = Math.sqrt(R_RING_IN * R_RING_IN - HALF * HALF);
const D = R_RING_IN / Math.SQRT2;

const CRIMSON = "#8B2B2B";
const CRIMSON_TEXT = "#6E1F1F";
const FONT_CHARM = "var(--font-charm), serif";
const FONT_SARABUN = "var(--font-sarabun), 'TH SarabunPSK', sans-serif";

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

function lonToRad(lonDeg: number): number {
  return ((-75 - lonDeg) * Math.PI) / 180;
}

function polar(r: number, lonDeg: number): Pt {
  const a = lonToRad(lonDeg);
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

function outerArcPath(rIn: number, rOut: number, signIdx: number): string {
  const start = signIdx * 30;
  const end = start + 30;
  const p1 = polar(rOut, start);
  const p2 = polar(rOut, end);
  const p3 = polar(rIn, end);
  const p4 = polar(rIn, start);
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 0 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 0 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

function cellPath(signIndex: number): string {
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

function textRotation(lonDeg: number): number {
  let rot = -75 - lonDeg + 90;
  rot = (((rot + 180) % 360) + 360) % 360 - 180;
  if (rot > 90) rot -= 180;
  else if (rot < -90) rot += 180;
  return rot;
}

const CELL_CENTERS: Pt[] = [
  { x: CX, y: CY - 130 },      // 0 เมษ
  { x: CX - 82, y: CY - 148 }, // 1 พฤษภ
  { x: CX - 148, y: CY - 82 }, // 2 มิถุน
  { x: CX - 130, y: CY },      // 3 กรกฎ
  { x: CX - 148, y: CY + 82 }, // 4 สิงห์
  { x: CX - 82, y: CY + 148 }, // 5 กันย์
  { x: CX, y: CY + 130 },      // 6 ตุลย์
  { x: CX + 82, y: CY + 148 }, // 7 พิจิก
  { x: CX + 148, y: CY + 82 }, // 8 ธนู
  { x: CX + 130, y: CY },      // 9 มังกร
  { x: CX + 148, y: CY - 82 }, // 10 กุมภ์
  { x: CX + 82, y: CY - 148 }, // 11 มีน
];

export function HorathainuWheel({
  hora,
  ringMode,
  highlightActive = true,
  interactive = false,
  onSelectCell,
  locale = "th",
}: {
  hora: HoraResult;
  ringMode: RingMode;
  highlightActive?: boolean;
  interactive?: boolean;
  onSelectCell?: (cellIndex: number) => void;
  locale?: "th" | "en";
}) {
  const isEn = locale === "en";
  const labels = useMemo(
    () => getRingLabels(hora.chart, ringMode, locale),
    [hora.chart, ringMode, locale]
  );

  return (
    <div className="mx-auto w-full max-w-[490px]">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="block h-auto w-full select-none"
        role="group"
        aria-label={isEn ? "ARMKANGHORA Horathainu 12-Cell Wheel" : "จักรดวงยามโหรทายหนู 12 ช่อง"}
      >
        <defs>
          <radialGradient id="htnParchment" cx="50%" cy="48%" r="54%">
            <stop offset="0%" stopColor="#FAF4E6" />
            <stop offset="72%" stopColor="#F2E6CD" />
            <stop offset="100%" stopColor="#E6D5B4" />
          </radialGradient>
        </defs>

        {/* Outer thin gold rim + dark gap */}
        <circle cx={CX} cy={CY} r={R_GOLD_RIM} fill="none" stroke="#DFB870" strokeWidth={1.6} strokeOpacity={0.85} />
        <circle cx={CX} cy={CY} r={R_OUTER} fill="url(#htnParchment)" stroke={CRIMSON} strokeWidth={2.2} />

        {/* Outer Ring: 12 segments (Time / Zodiac / House) */}
        <g style={{ fontFamily: FONT_SARABUN }}>
          {Array.from({ length: 12 }, (_, idx) => {
            const isActive = highlightActive && idx === hora.activeCell;
            const midLon = idx * 30 + 15;
            const pt = polar((R_RING_OUT + R_OUTER) / 2, midLon);
            const rot = textRotation(midLon);
            return (
              <g
                key={`ring-${idx}`}
                onClick={() => interactive && onSelectCell?.(idx)}
                className={interactive ? "cursor-pointer" : undefined}
              >
                <path
                  d={outerArcPath(R_RING_OUT, R_OUTER, idx)}
                  fill={isActive ? "#E6B450" : "transparent"}
                  stroke={CRIMSON}
                  strokeWidth={1.4}
                />
                <text
                  x={pt.x}
                  y={pt.y}
                  fill={CRIMSON_TEXT}
                  fontSize={ringMode === "time" ? 13 : 13.5}
                  fontWeight={isActive ? 700 : 400}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${rot} ${pt.x} ${pt.y})`}
                  pointerEvents="none"
                >
                  {labels[idx]}
                </text>
              </g>
            );
          })}
        </g>

        {/* Double crimson inner ring border */}
        <circle cx={CX} cy={CY} r={R_RING_OUT} fill="none" stroke={CRIMSON} strokeWidth={2} />
        <circle cx={CX} cy={CY} r={R_RING_IN} fill="url(#htnParchment)" stroke={CRIMSON} strokeWidth={1.5} />

        {/* 12 Inner Traditional Cells */}
        <g>
          {Array.from({ length: 12 }, (_, idx) => {
            const isActive = highlightActive && idx === hora.activeCell;
            const isAsc = idx === hora.asc;
            const digits = hora.chart.cells[idx] ? hora.chart.cells[idx].split("") : [];
            const center = CELL_CENTERS[idx];
            const totalItems = (isAsc ? 1 : 0) + digits.length;
            const cols = totalItems <= 2 ? Math.max(1, totalItems) : 2;
            const rows = Math.max(1, Math.ceil(totalItems / cols));

            return (
              <g
                key={`cell-${idx}`}
                onClick={() => interactive && onSelectCell?.(idx)}
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : undefined}
                onKeyDown={(e) => {
                  if (interactive && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onSelectCell?.(idx);
                  }
                }}
                className={interactive ? "cursor-pointer outline-none" : undefined}
              >
                <path
                  d={cellPath(idx)}
                  fill={isActive ? "rgba(229, 178, 72, 0.45)" : "transparent"}
                  stroke={CRIMSON}
                  strokeWidth={1.6}
                />

                {/* Custom Crimson ลั glyph */}
                {isAsc && (() => {
                  const col = 0;
                  const row = 0;
                  const x = center.x + (col - (cols - 1) / 2) * 26;
                  const y = center.y + (row - (rows - 1) / 2) * 28;
                  return (
                    <image
                      href="/images/astrology/lagna-glyph.png"
                      x={x - 13.5}
                      y={y - 13.5}
                      width={27}
                      height={27}
                      preserveAspectRatio="xMidYMid meet"
                      pointerEvents="none"
                    />
                  );
                })()}

                {/* Planet Thai numerals in Charm Bold (700) solid black */}
                {digits.map((d, di) => {
                  const posIdx = (isAsc ? 1 : 0) + di;
                  const col = posIdx % cols;
                  const row = Math.floor(posIdx / cols);
                  const x = center.x + (col - (cols - 1) / 2) * 26;
                  const y = center.y + (row - (rows - 1) / 2) * 28;
                  return (
                    <text
                      key={`${idx}-${d}-${di}`}
                      x={x}
                      y={y + 2}
                      fill="#111111"
                      fontFamily={FONT_CHARM}
                      fontSize={totalItems > 3 ? 23 : 26}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      pointerEvents="none"
                    >
                      {toThaiDigits(d)}
                    </text>
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Center Square: Charm Bold crimson (ยาม N / วัน... / กลางวัน|กลางคืน) */}
        <g>
          <rect
            x={CX - HALF}
            y={CY - HALF}
            width={HALF * 2}
            height={HALF * 2}
            fill="#F3E7CE"
            stroke={CRIMSON}
            strokeWidth={1.8}
          />
          <text
            x={CX}
            y={CY - 19}
            fill="#7A2424"
            fontFamily={FONT_CHARM}
            fontSize={21}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {isEn ? `Yam ${hora.yam}` : `ยาม ${hora.yam}`}
          </text>
          <text
            x={CX}
            y={CY + 5}
            fill="#7A2424"
            fontFamily={FONT_CHARM}
            fontSize={14}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {isEn ? hora.dayNameEn : `วัน${hora.dayNameTh}`}
          </text>
          <text
            x={CX}
            y={CY + 26}
            fill="#7A2424"
            fontFamily={FONT_CHARM}
            fontSize={12.5}
            fontWeight={700}
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {isEn ? hora.periodEn : hora.period}
          </text>
        </g>
      </svg>
    </div>
  );
}
