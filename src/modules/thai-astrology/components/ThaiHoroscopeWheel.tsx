"use client";

import { useMemo } from "react";
import {
  HOUSES_META,
  NAKSHATRAS,
  PLANETS_META,
  ZODIAC_SIGNS_META,
} from "../constants";
import type { ChartSnapshot, PlanetPosition } from "../types";

export type WheelMode = "rasi" | "bhava" | "navamsa" | "drekkana" | "dasamsa";

const CX = 340;
const CY = 340;

/** Maps ecliptic longitude [0, 360) to SVG radians with เมษ (0°–30°) centered at 12 o'clock, counter-clockwise */
function lonToRad(lonDeg: number): number {
  return ((-75 - lonDeg) * Math.PI) / 180;
}

function polar(r: number, lonDeg: number): { x: number; y: number } {
  const a = lonToRad(lonDeg);
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

function getSignForMode(p: PlanetPosition, mode: WheelMode): number {
  switch (mode) {
    case "navamsa":
      return p.navamsa_sign;
    case "drekkana":
      return p.drekkana_sign;
    case "dasamsa":
      return p.dasamsa_sign;
    default:
      return p.sign_index;
  }
}

interface PinItem {
  id: string;
  label: string;
  lon: number;
  displayLon: number;
  shortDeg: string;
  color: string;
  isAsc?: boolean;
  isRetro?: boolean;
}

/** Gently spreads outer pointer pin angles so close conjunctions stay legible */
function spreadPins(items: PinItem[], minGapDeg = 7.5): PinItem[] {
  if (items.length <= 1) return items;
  const sorted = [...items].sort((a, b) => a.lon - b.lon).map((it) => ({ ...it, displayLon: it.lon }));
  for (let pass = 0; pass < 6; pass++) {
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

export function ThaiHoroscopeWheel({
  natal,
  transit,
  mode = "rasi",
  locale = "th",
  showTransit = true,
}: {
  natal: ChartSnapshot;
  transit: ChartSnapshot | null;
  mode?: WheelMode;
  locale?: "th" | "en";
  showTransit?: boolean;
}) {
  const isEn = locale === "en";
  const asc = natal.ascendant;
  const ascSign = asc
    ? mode === "navamsa"
      ? asc.navamsa_sign
      : mode === "drekkana"
        ? asc.drekkana_sign
        : mode === "dasamsa"
          ? asc.dasamsa_sign
          : asc.sign_index
    : null;

  const natalBySign = useMemo(() => {
    const map: string[][] = Array.from({ length: 12 }, () => []);
    if (asc && ascSign !== null) {
      map[ascSign].push("ลั");
    }
    for (const p of natal.planets) {
      const s = getSignForMode(p, mode);
      map[s].push(p.is_retrograde ? `${p.thai_numeral}พ` : p.thai_numeral);
    }
    return map;
  }, [natal.planets, asc, ascSign, mode]);

  const transitBySign = useMemo(() => {
    const map: string[][] = Array.from({ length: 12 }, () => []);
    if (!transit || !showTransit) return map;
    for (const p of transit.planets) {
      const s = getSignForMode(p, mode);
      map[s].push(p.thai_numeral);
    }
    return map;
  }, [transit, showTransit, mode]);

  const pins = useMemo(() => {
    if (mode !== "rasi" && mode !== "bhava") return [];
    const raw: PinItem[] = natal.planets.map((p) => ({
      id: p.code,
      label: p.thai_numeral,
      lon: p.longitude,
      displayLon: p.longitude,
      shortDeg: `${ZODIAC_SIGNS_META[p.sign_index].short_th} ${p.dms.short}`,
      color: PLANETS_META[p.code].color,
      isRetro: p.is_retrograde,
    }));
    if (asc) {
      raw.push({
        id: "asc",
        label: "ลั",
        lon: asc.longitude,
        displayLon: asc.longitude,
        shortDeg: `${ZODIAC_SIGNS_META[asc.sign_index].short_th} ${asc.dms.short}`,
        color: "#D6B66C",
        isAsc: true,
      });
    }
    return spreadPins(raw, 8.2);
  }, [natal.planets, asc, mode]);

  const modeTitle: Record<WheelMode, { th: string; en: string }> = {
    rasi: { th: "ราศีจักร", en: "Rasi (D1)" },
    bhava: { th: "ภวจักร", en: "Bhava" },
    navamsa: { th: "นวางค์จักร", en: "Navamsa (D9)" },
    drekkana: { th: "ตรียางค์จักร", en: "Drekkana (D3)" },
    dasamsa: { th: "ทศมังศ์", en: "Dasamsa (D10)" },
  };

  return (
    <div className="relative mx-auto w-full max-w-[680px]">
      <svg
        viewBox="0 0 680 680"
        className="h-auto w-full select-none"
        role="img"
        aria-label={isEn ? `Thai horoscope ${modeTitle[mode].en} chart` : `ผังดวงชะตาไทย ${modeTitle[mode].th}`}
      >
        <defs>
          <radialGradient id="wheelBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#17233B" />
            <stop offset="72%" stopColor="#10182C" />
            <stop offset="100%" stopColor="#0B1120" />
          </radialGradient>
        </defs>

        {/* Base cosmic circle */}
        <circle cx={CX} cy={CY} r={266} fill="url(#wheelBg)" stroke="#D6B66C" strokeWidth={1.5} strokeOpacity={0.65} />

        {/* 1. Degree ticks (360°, every 1° fine, 5° mid, 10° strong, 30° zodiac boundary) */}
        {Array.from({ length: 180 }, (_, i) => i * 2).map((deg) => {
          const isSign = deg % 30 === 0;
          const isTen = deg % 10 === 0;
          const rIn = isSign ? 242 : isTen ? 248 : 254;
          const p1 = polar(rIn, deg);
          const p2 = polar(260, deg);
          return (
            <line
              key={deg}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isSign ? "#D6B66C" : "#B9B5AD"}
              strokeWidth={isSign ? 1.4 : isTen ? 0.8 : 0.4}
              strokeOpacity={isSign ? 0.9 : isTen ? 0.45 : 0.25}
            />
          );
        })}

        {/* Concentric rings */}
        <circle cx={CX} cy={CY} r={260} fill="none" stroke="#D6B66C" strokeWidth={0.8} strokeOpacity={0.5} />
        <circle cx={CX} cy={CY} r={242} fill="none" stroke="#D6B66C" strokeWidth={0.8} strokeOpacity={0.45} />
        <circle cx={CX} cy={CY} r={198} fill="none" stroke="#D6B66C" strokeWidth={0.9} strokeOpacity={0.55} />
        <circle cx={CX} cy={CY} r={160} fill="none" stroke="#D6B66C" strokeWidth={1.2} strokeOpacity={0.75} />
        <circle cx={CX} cy={CY} r={54} fill="#0D1526" stroke="#D6B66C" strokeWidth={1.2} strokeOpacity={0.85} />

        {/* 2. 27 Nakshatra & ฤกษ์ dividers + labels */}
        {NAKSHATRAS.map((nak) => {
          const startLon = (nak.index * 360) / 27;
          const midLon = ((nak.index + 0.5) * 360) / 27;
          const p1 = polar(198, startLon);
          const p2 = polar(242, startLon);
          const tp = polar(221, midLon);
          const rotDeg = -75 - midLon + 90;
          const readableRot = rotDeg < -90 && rotDeg > -270 ? rotDeg + 180 : rotDeg;
          return (
            <g key={nak.index}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#D6B66C" strokeWidth={0.45} strokeOpacity={0.35} />
              <text
                x={tp.x}
                y={tp.y}
                fill="#D6C8A4"
                fontSize={7.2}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${readableRot} ${tp.x} ${tp.y})`}
                opacity={0.85}
              >
                {nak.th}
              </text>
              <text
                x={tp.x}
                y={tp.y + 8.5}
                fill="#9FA8BC"
                fontSize={5.8}
                textAnchor="middle"
                dominantBaseline="middle"
                transform={`rotate(${readableRot} ${tp.x} ${tp.y})`}
                opacity={0.78}
              >
                {nak.roek_th}
              </text>
            </g>
          );
        })}

        {/* 3. 12 Zodiac sector dividers (from center square to outer rim) + transit ring */}
        {ZODIAC_SIGNS_META.map((sign) => {
          const boundaryLon = sign.index * 30;
          const midLon = boundaryLon + 15;
          const inner = polar(54, boundaryLon);
          const outer = polar(272, boundaryLon);
          const signLabelPt = polar(278, midLon);
          const natalPt = polar(112, midLon);
          const transitPt = polar(179, midLon);
          const houseNum = ascSign !== null ? ((sign.index - ascSign + 12) % 12) + 1 : null;
          const houseLabel = houseNum ? HOUSES_META[houseNum - 1].th : "";
          const housePt = polar(74, midLon);
          const isAscSector = ascSign === sign.index;

          return (
            <g key={sign.index}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={isAscSector ? "#F5D98E" : "#D6B66C"}
                strokeWidth={isAscSector ? 1.5 : 0.9}
                strokeOpacity={isAscSector ? 0.95 : 0.5}
              />
              {/* Zodiac sign name just outside degree ring */}
              <text
                x={signLabelPt.x}
                y={signLabelPt.y}
                fill={isAscSector ? "#F5D98E" : "#D6B66C"}
                fontSize={10.5}
                fontWeight={isAscSector ? 700 : 500}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {isEn ? sign.en.slice(0, 3).toUpperCase() : sign.th}
              </text>

              {/* House label inside core */}
              {houseLabel && (
                <text
                  x={housePt.x}
                  y={housePt.y}
                  fill="#90A4C8"
                  fontSize={7.8}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  opacity={0.85}
                >
                  {houseLabel}
                </text>
              )}

              {/* Natal Thai numerals inside sector */}
              <text
                x={natalPt.x}
                y={natalPt.y}
                fill={isAscSector ? "#FFF5D6" : "#F8F5EF"}
                fontSize={natalBySign[sign.index].length > 3 ? 13 : 16}
                fontWeight={600}
                textAnchor="middle"
                dominantBaseline="middle"
                letterSpacing={1.5}
              >
                {natalBySign[sign.index].join(" ")}
              </text>

              {/* Transit Thai numerals in outer band (160..198) */}
              {transitBySign[sign.index].length > 0 && (
                <text
                  x={transitPt.x}
                  y={transitPt.y}
                  fill="#7CC4FA"
                  fontSize={11.5}
                  fontWeight={600}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  letterSpacing={1}
                >
                  {transitBySign[sign.index].join(" ")}
                </text>
              )}
            </g>
          );
        })}

        {/* Bhava house cusp dashed markers */}
        {mode === "bhava" &&
          natal.houses.map((h) => {
            const p1 = polar(54, h.cusp_longitude);
            const p2 = polar(160, h.cusp_longitude);
            return (
              <line
                key={`cusp-${h.house_number}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#7EE0E0"
                strokeWidth={0.9}
                strokeDasharray="3 3"
                strokeOpacity={0.7}
              />
            );
          })}

        {/* 4. Outer radial pointer pins with exact degree/arcmin (Rasi & Bhava modes) */}
        {pins.map((pin) => {
          const anchor = polar(242, pin.lon);
          const dotPt = polar(306, pin.displayLon);
          const textPt = polar(324, pin.displayLon);
          const isLeft = textPt.x < CX;
          return (
            <g key={pin.id}>
              <line
                x1={anchor.x}
                y1={anchor.y}
                x2={dotPt.x}
                y2={dotPt.y}
                stroke={pin.color}
                strokeWidth={pin.isAsc ? 1.3 : 0.75}
                strokeOpacity={0.75}
              />
              <circle cx={anchor.x} cy={anchor.y} r={2} fill={pin.color} />
              <circle
                cx={dotPt.x}
                cy={dotPt.y}
                r={9.5}
                fill={pin.isAsc ? "#D6B66C" : "#17233B"}
                stroke={pin.color}
                strokeWidth={1.3}
              />
              <text
                x={dotPt.x}
                y={dotPt.y + 0.5}
                fill={pin.isAsc ? "#10182C" : "#F8F5EF"}
                fontSize={9.5}
                fontWeight={700}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {pin.label}
              </text>
              <text
                x={textPt.x}
                y={textPt.y}
                fill={pin.isAsc ? "#F5D98E" : "#B9B5AD"}
                fontSize={7.2}
                textAnchor={isLeft ? "end" : "start"}
                dominantBaseline="middle"
              >
                {pin.shortDeg}
                {pin.isRetro ? " (พ)" : ""}
              </text>
            </g>
          );
        })}

        {/* 5. Center crest */}
        <rect
          x={CX - 34}
          y={CY - 34}
          width={68}
          height={68}
          rx={6}
          fill="#0B1120"
          stroke="#D6B66C"
          strokeWidth={1}
          strokeOpacity={0.75}
        />
        <text x={CX} y={CY - 12} fill="#D6B66C" fontSize={9} fontWeight={600} textAnchor="middle">
          {isEn ? modeTitle[mode].en : modeTitle[mode].th}
        </text>
        <text x={CX} y={CY + 4} fill="#F8F5EF" fontSize={12} fontWeight={700} textAnchor="middle">
          {asc ? asc.dms.short : "—"}
        </text>
        <text x={CX} y={CY + 19} fill="#9FA8BC" fontSize={7.5} textAnchor="middle">
          {asc ? (isEn ? ZODIAC_SIGNS_META[asc.sign_index].en : `ลัคนา${ZODIAC_SIGNS_META[asc.sign_index].th}`) : isEn ? "No Asc" : "ไม่ระบุเวลา"}
        </text>
      </svg>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-cream" />
          {isEn ? "Natal planets (inner)" : "ดาวกำเนิด (วงใน)"}
        </span>
        {transit && showTransit && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#7CC4FA]" />
            {isEn ? "Transit planets (middle)" : "ดาวจร (วงกลาง)"}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gold" />
          {isEn ? "Ascendant (ลั) · (พ) = Retrograde" : "ลัคนา (ลั) · (พ) = ดาวพักร์/ถอยหลัง"}
        </span>
      </div>
    </div>
  );
}
