"use client";

import type { HoraResult, RingMode } from "../../../../hora-engine.mjs";
import { getRingLabels, SIGN_SYMBOLS, toThaiDigits } from "../../../../hora-engine.mjs";
import type { Locale } from "@/types";

/**
 * Converts a compass angle (0° = 12 o'clock top, positive = clockwise) to SVG Cartesian coordinates.
 */
function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arcSector(cx: number, cy: number, rIn: number, rOut: number, aStart: number, aEnd: number) {
  const p1 = polar(cx, cy, rOut, aStart);
  const p2 = polar(cx, cy, rOut, aEnd);
  const p3 = polar(cx, cy, rIn, aEnd);
  const p4 = polar(cx, cy, rIn, aStart);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOut} ${rOut} 0 0 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rIn} ${rIn} 0 0 0 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

/**
 * 12-cell counter-clockwise Thai zodiac wheel (ดวงจักรราศีโหรทายหนู).
 * Index 0 (เมษ / Aries) is centered at 12 o'clock (top), progressing counter-clockwise:
 * index 1 (พฤษภ) at 11 o'clock, ..., index 11 (มีน) at 1 o'clock.
 */
export function HorathainuWheel({
  hora,
  ringMode,
  selectedCell,
  onSelectCell,
  locale,
}: {
  hora: HoraResult;
  ringMode: RingMode;
  selectedCell: number;
  onSelectCell: (index: number) => void;
  locale: Locale;
}) {
  const isEn = locale === "en";
  const labels = getRingLabels(hora.chart, ringMode, locale);

  const cx = 260;
  const cy = 260;
  const rOuterRim = 246;
  const rOuterMid = 200;
  const rInnerMid = 104;

  return (
    <div className="mx-auto w-full max-w-[520px]">
      <svg
        viewBox="0 0 520 520"
        role="img"
        aria-label={
          isEn
            ? `Horathainu 12-cell wheel — ${hora.dayNameEn} ${hora.periodEn} Yam ${hora.yam}, active cell ${hora.activeSignEn}`
            : `จักรราศีดวงยามโหรทายหนู วัน${hora.dayNameTh} ${hora.period} ยาม ${hora.yam} ช่องปัจจุบันราศี${hora.activeSignTh}`
        }
        className="h-auto w-full select-none drop-shadow-2xl"
      >
        <defs>
          <filter id="active-gold-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="wheel-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#17233B" />
            <stop offset="100%" stopColor="#0D1426" />
          </radialGradient>
        </defs>

        {/* Backdrop circle & orbital hairlines */}
        <circle cx={cx} cy={cy} r={254} fill="none" stroke="#D6B66C" strokeOpacity="0.2" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rOuterRim} fill="url(#wheel-bg)" stroke="#D6B66C" strokeOpacity="0.55" strokeWidth="1.2" />

        {/* 12 Zodiac Cells (counter-clockwise, Aries centered at 0° top) */}
        {Array.from({ length: 12 }, (_, i) => {
          const centerAngle = -i * 30;
          const aStart = centerAngle - 15;
          const aEnd = centerAngle + 15;
          const isActive = i === hora.activeCell;
          const isSelected = i === selectedCell;
          const isAsc = i === hora.asc;
          const planetsRaw = hora.chart.cells[i];
          const planetsDisplay = planetsRaw ? toThaiDigits(planetsRaw) : "";

          const outerLabelPos = polar(cx, cy, 224, centerAngle);
          const signPos = polar(cx, cy, 179, centerAngle);
          const planetPos = polar(cx, cy, 146, centerAngle);
          const ascPos = polar(cx, cy, 118, centerAngle);

          // Split long planet strings onto 2 lines if 4+ planets share one cell
          const pLine1 = planetsDisplay.length > 3 ? planetsDisplay.slice(0, Math.ceil(planetsDisplay.length / 2)) : planetsDisplay;
          const pLine2 = planetsDisplay.length > 3 ? planetsDisplay.slice(Math.ceil(planetsDisplay.length / 2)) : "";

          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`${labels[i]} — ${planetsDisplay || (isEn ? "empty" : "ว่าง")}${isAsc ? " (Ascendant)" : ""}`}
              onClick={() => onSelectCell(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectCell(i);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {/* Outer ring sector */}
              <path
                d={arcSector(cx, cy, rOuterMid, rOuterRim, aStart, aEnd)}
                fill={
                  isActive
                    ? "rgba(214, 182, 108, 0.28)"
                    : isSelected
                      ? "rgba(214, 182, 108, 0.12)"
                      : "rgba(16, 24, 44, 0.85)"
                }
                stroke={isActive ? "#D6B66C" : "rgba(214, 182, 108, 0.3)"}
                strokeWidth={isActive ? 1.6 : 0.8}
                className="transition-colors duration-200 hover:fill-[#D6B66C]/20"
              />

              {/* Inner planet sector */}
              <path
                d={arcSector(cx, cy, rInnerMid, rOuterMid, aStart, aEnd)}
                fill={
                  isActive
                    ? "rgba(214, 182, 108, 0.2)"
                    : isSelected
                      ? "rgba(30, 45, 75, 0.95)"
                      : "rgba(23, 35, 59, 0.82)"
                }
                stroke={isActive ? "#E8CF92" : isSelected ? "#D6B66C" : "rgba(214, 182, 108, 0.26)"}
                strokeWidth={isActive ? 1.8 : isSelected ? 1.2 : 0.8}
                filter={isActive ? "url(#active-gold-glow)" : undefined}
                className="transition-colors duration-200 hover:fill-[#1E2D4B]"
              />

              {/* Outer ring label (Time / Zodiac / House) */}
              <text
                x={outerLabelPos.x}
                y={outerLabelPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isActive ? "#F8F5EF" : "#D6B66C"}
                fontSize={ringMode === "time" ? "9.5" : isEn && ringMode === "house" ? "7.8" : "10.5"}
                fontWeight={isActive ? "600" : "500"}
              >
                {labels[i].length > 12 ? `${labels[i].slice(0, 11)}…` : labels[i]}
              </text>

              {/* Subtle zodiac glyph near outer inner-border */}
              <text
                x={signPos.x}
                y={signPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isActive ? "#E8CF92" : "rgba(185, 181, 173, 0.45)"}
                fontSize="10"
                aria-hidden="true"
              >
                {SIGN_SYMBOLS[i]}
              </text>

              {/* Planets (Thai numerals) */}
              {planetsDisplay ? (
                pLine2 ? (
                  <>
                    <text
                      x={planetPos.x}
                      y={planetPos.y - 7}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? "#FFF7E0" : "#F8F5EF"}
                      fontSize="14.5"
                      fontWeight="600"
                      letterSpacing="1"
                    >
                      {pLine1}
                    </text>
                    <text
                      x={planetPos.x}
                      y={planetPos.y + 9}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isActive ? "#FFF7E0" : "#F8F5EF"}
                      fontSize="14.5"
                      fontWeight="600"
                      letterSpacing="1"
                    >
                      {pLine2}
                    </text>
                  </>
                ) : (
                  <text
                    x={planetPos.x}
                    y={planetPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isActive ? "#FFF7E0" : "#F8F5EF"}
                    fontSize="16"
                    fontWeight="600"
                    letterSpacing="1.5"
                  >
                    {pLine1}
                  </text>
                )
              ) : (
                <text
                  x={planetPos.x}
                  y={planetPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="rgba(185, 181, 173, 0.22)"
                  fontSize="10"
                >
                  ·
                </text>
              )}

              {/* Ascendant marker (ลั / ASC) */}
              {isAsc && (
                <text
                  x={ascPos.x}
                  y={ascPos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#F3E2B3"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {isEn ? "ASC" : "ลั"}
                </text>
              )}
            </g>
          );
        })}

        {/* Inner decorative ring */}
        <circle cx={cx} cy={cy} r={rInnerMid} fill="#10182C" stroke="#D6B66C" strokeWidth="1.6" />
        <circle cx={cx} cy={cy} r={96} fill="none" stroke="#D6B66C" strokeOpacity="0.35" strokeWidth="0.75" strokeDasharray="2 4" />

        {/* Center Medallion: Astrological Weekday / Period / Yam */}
        <text x={cx} y={cy - 34} textAnchor="middle" fill="#D6B66C" fontSize="11" letterSpacing="2">
          {hora.mode === "LIVE" ? "● LIVE" : "◆ MANUAL"}
        </text>
        <text x={cx} y={cy - 6} textAnchor="middle" fill="#F8F5EF" fontSize="20" fontWeight="600">
          {isEn ? hora.dayNameEn : `วัน${hora.dayNameTh}`}
        </text>
        <text x={cx} y={cy + 18} textAnchor="middle" fill="#B9B5AD" fontSize="13">
          {isEn ? hora.periodEn : hora.period}
        </text>
        <text x={cx} y={cy + 44} textAnchor="middle" fill="#E8CF92" fontSize="18" fontWeight="700">
          {isEn ? `Yam ${hora.yam}` : `ยามที่ ${hora.yam}`}
        </text>
        <text x={cx} y={cy + 65} textAnchor="middle" fill="#B9B5AD" fontSize="9.5" className="font-mono">
          {hora.yamStart}–{hora.yamEnd}
        </text>
      </svg>
    </div>
  );
}
