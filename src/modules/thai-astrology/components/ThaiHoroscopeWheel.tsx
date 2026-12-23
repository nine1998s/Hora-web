"use client";

import { useMemo, useRef, useState } from "react";
import {
  GitBranch,
  Maximize2,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  HOUSES_META,
  NAKSHATRAS,
  PLANETS_META,
  ZODIAC_SIGNS_META,
} from "../constants";
import type { AspectRecord, ChartSnapshot, PlanetCode, PlanetPosition } from "../types";
import {
  CX,
  CY,
  RADII,
  WHEEL_SIZE,
  describeSectorPath,
  isTangentialFlipped,
  polar,
  spreadAngularItems,
  tangentialTextRotation,
} from "./wheel-math";
import { useWheelZoom } from "./useWheelZoom";
import { WheelInspectorPanel, type WheelSelection } from "./WheelInspectorPanel";
import { ClassicThaiWheelLayers } from "./ClassicThaiWheelLayers";

export type WheelMode = "rasi" | "bhava" | "navamsa" | "drekkana" | "dasamsa";
export type WheelTheme = "observatory" | "classic";

const FONT_NUMERAL = "var(--font-charm), serif";
const FONT_LABEL = "var(--font-sarabun), 'TH SarabunPSK', sans-serif";

/** Traditional Thai Navamsa/Triyang lord digits for the 12 signs (Aries=3..Pisces=5; Saturn=7 rules Aquarius) */
const NAVAMSA_LORD_DIGITS = ["3", "6", "4", "2", "1", "4", "6", "3", "5", "7", "7", "5"] as const;

/** Traditional Thai Poison Triyangs (ตรียางค์ลูกพิษ 12 ช่อง: นาค 4, ครุฑ 4, สุนัข 4) keyed by cellIndex (0..35) */
const POISON_TRIYANG: Record<number, { label: string; color: string }> = {
  0: { label: "นาค", color: "#FB7185" },   // เมษ T1
  4: { label: "ครุฑ", color: "#FBBF24" },  // พฤษภ T2
  8: { label: "สุนัข", color: "#C084FC" },  // เมถุน T3
  11: { label: "สุนัข", color: "#C084FC" }, // กรกฎ T3
  13: { label: "ครุฑ", color: "#FBBF24" }, // สิงห์ T2
  15: { label: "นาค", color: "#FB7185" },  // กันย์ T1
  19: { label: "ครุฑ", color: "#FBBF24" }, // ตุล T2
  23: { label: "สุนัข", color: "#C084FC" }, // พิจิก T3
  24: { label: "นาค", color: "#FB7185" },  // ธนู T1
  29: { label: "สุนัข", color: "#C084FC" }, // มังกร T3
  31: { label: "ครุฑ", color: "#FBBF24" }, // กุมภ์ T2
  33: { label: "นาค", color: "#FB7185" },  // มีน T1
};

const ASPECT_COLORS: Record<AspectRecord["type"], string> = {
  conjunction: "#D6B66C",
  opposition: "#E87A5D",
  trine: "#7CC4FA",
  square: "#F08CAE",
  sextile: "#6FD195",
};

/** Deterministic background stars inside the observatory stage */
const BG_STARS = Array.from({ length: 64 }, (_, i) => {
  const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
  const s3 = Math.sin(i * 419.2 + 74.7) * 43758.5453;
  const f = (n: number) => n - Math.floor(n);
  return {
    x: f(s1) * WHEEL_SIZE,
    y: f(s2) * WHEEL_SIZE,
    r: 0.6 + f(s3) * 1.4,
    o: 0.18 + f(s1 + s2) * 0.45,
  };
});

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

function getEffectiveLon(p: PlanetPosition, mode: WheelMode): number {
  if (mode === "rasi" || mode === "bhava") return p.longitude;
  return getSignForMode(p, mode) * 30 + 15;
}

export function ThaiHoroscopeWheel({
  natal,
  transit,
  aspects = [],
  method = "nirayana",
  mode = "rasi",
  locale = "th",
  showTransit = true,
}: {
  natal: ChartSnapshot;
  transit: ChartSnapshot | null;
  aspects?: AspectRecord[];
  method?: "nirayana" | "suriyayatra";
  mode?: WheelMode;
  locale?: "th" | "en";
  showTransit?: boolean;
}) {
  const isEn = locale === "en";
  const svgRef = useRef<SVGSVGElement | null>(null);
  const cameraGroupRef = useRef<SVGGElement | null>(null);
  const {
    detailLevel,
    zoomPercent,
    isDragging,
    zoomIn,
    zoomOut,
    resetView,
    focusPoint,
  } = useWheelZoom(svgRef, cameraGroupRef);

  const [selection, setSelection] = useState<WheelSelection>({ kind: "none" });
  const [wheelTheme, setWheelTheme] = useState<WheelTheme>("observatory");
  const [showAspects, setShowAspects] = useState(true);
  const [showNakshatraPadas, setShowNakshatraPadas] = useState(true);
  const [showConstellation, setShowConstellation] = useState(true);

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
  const ascEffectiveLon = asc
    ? mode === "rasi" || mode === "bhava"
      ? asc.longitude
      : (ascSign ?? 0) * 30 + 15
    : null;

  // Spread natal & transit planet visual positions without mutating underlying calculation data
  const natalMarkers = useMemo(() => {
    const raw = natal.planets.map((p) => ({
      id: p.code,
      planet: p,
      lon: getEffectiveLon(p, mode),
    }));
    return spreadAngularItems(raw, mode === "rasi" || mode === "bhava" ? 13 : 11);
  }, [natal.planets, mode]);

  const transitMarkers = useMemo(() => {
    if (!transit || !showTransit) return [];
    const raw = transit.planets.map((p) => ({
      id: p.code,
      planet: p,
      lon: getEffectiveLon(p, mode),
    }));
    return spreadAngularItems(raw, 10);
  }, [transit, showTransit, mode]);

  const handleSelect = (next: WheelSelection) => {
    setSelection(next);
    if (next.kind === "none") {
      resetView();
      return;
    }
    if (next.kind === "zodiac") {
      focusPoint(next.signIndex * 30 + 15, (RADII.zodiacOuter + RADII.houseInner) / 2, 1.95, 1.05);
      return;
    }
    if (next.kind === "house") {
      const signIdx = ascSign !== null ? (ascSign + next.houseNumber - 1) % 12 : next.houseNumber - 1;
      focusPoint(signIdx * 30 + 15, (RADII.houseOuter + RADII.natalOrbit) / 2, 2.05, 0.95);
      return;
    }
    if (next.kind === "ascendant" && ascEffectiveLon !== null) {
      focusPoint(ascEffectiveLon, RADII.natalOrbit, 2.35, 0.9);
      return;
    }
    if (next.kind === "planet") {
      const found = natalMarkers.find((m) => m.id === next.code);
      if (found) focusPoint(found.displayLon, RADII.natalOrbit, 2.35, 0.9);
    }
  };

  const handleReset = () => {
    setSelection({ kind: "none" });
    resetView();
  };

  const modeTitle: Record<WheelMode, { th: string; en: string }> = {
    rasi: { th: "ดวงจักร", en: "Rasi (D1)" },
    bhava: { th: "ภวจักร", en: "Bhava" },
    navamsa: { th: "นวางค์ D9", en: "Navamsa (D9)" },
    drekkana: { th: "ตรียางค์ D3", en: "Drekkana (D3)" },
    dasamsa: { th: "ทศมังศ์ D10", en: "Dasamsa (D10)" },
  };

  const focusedSignIndex =
    selection.kind === "zodiac"
      ? selection.signIndex
      : selection.kind === "house"
        ? ascSign !== null
          ? (ascSign + selection.houseNumber - 1) % 12
          : selection.houseNumber - 1
        : null;

  const focusedPlanetCode: PlanetCode | null = selection.kind === "planet" ? selection.code : null;
  const showPadaLines = showNakshatraPadas;
  const showPadaNumbers = showNakshatraPadas;

  return (
    <div
      data-testid="horoscope-observatory"
      className="grid gap-5 rounded-3xl border border-gold/30 bg-[#0D1528]/90 p-3 shadow-2xl sm:p-5 lg:grid-cols-12"
    >
      {/* Left/Center: Interactive 9-Layer SVG Observatory Stage (0px overlap, 0px layout shift) */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-gold/20 bg-navy lg:col-span-8">
        {/* Top Observatory Toolbar (in-flow header above SVG — never overlaps wheel on mobile or desktop) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 bg-[#0D1528]/95 px-2.5 py-2 sm:px-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={zoomIn}
              aria-label={isEn ? "Zoom in" : "ซูมเข้า"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gold/35 bg-navy text-gold transition-colors hover:bg-gold hover:text-navy"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={zoomOut}
              aria-label={isEn ? "Zoom out" : "ซูมออก"}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gold/35 bg-navy text-gold transition-colors hover:bg-gold hover:text-navy"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label={isEn ? "Reset view" : "รีเซ็ตมุมมอง"}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-gold/35 bg-navy px-2.5 text-[11px] font-medium text-cream transition-colors hover:border-gold hover:text-gold"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">{isEn ? "Fit" : "พอดีจอ"}</span>
            </button>
            <span
              data-testid="wheel-zoom-readout"
              className="rounded-full border border-gold/20 bg-navy/80 px-2 py-1 font-mono text-[10px] text-gold/90"
            >
              {zoomPercent}% · {detailLevel.toUpperCase()}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Visual Theme Switcher: Observatory (Navy/Gold) vs Classic Thai (Parchment/Crimson) */}
            <div
              role="group"
              aria-label={isEn ? "Chart visual theme" : "รูปแบบผังดวง"}
              className="inline-flex h-8 items-center rounded-full border border-gold/30 bg-navy p-0.5 text-[11px]"
            >
              <button
                type="button"
                aria-pressed={wheelTheme === "observatory"}
                onClick={() => {
                  setWheelTheme("observatory");
                  resetView();
                }}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  wheelTheme === "observatory"
                    ? "bg-gold text-navy"
                    : "text-muted hover:text-cream"
                }`}
              >
                {isEn ? "Observatory" : "ดาราศาสตร์"}
              </button>
              <button
                type="button"
                aria-pressed={wheelTheme === "classic"}
                onClick={() => {
                  setWheelTheme("classic");
                  resetView();
                }}
                className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                  wheelTheme === "classic"
                    ? "bg-gold text-navy"
                    : "text-muted hover:text-cream"
                }`}
              >
                {isEn ? "Classic" : "ไทยโบราณ"}
              </button>
            </div>
            {asc && (
              <button
                type="button"
                onClick={() => handleSelect({ kind: "ascendant" })}
                aria-label={isEn ? "Focus ascendant" : "โฟกัสลัคนา"}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[11px] transition-colors ${
                  selection.kind === "ascendant"
                    ? "border-gold bg-ivory font-semibold text-navy"
                    : "border-gold/30 bg-navy text-gold hover:border-gold"
                }`}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gold/60 bg-ivory p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="h-3.5 w-3.5 object-contain" />
                </span>
                <span className="hidden sm:inline">{isEn ? "Asc" : "ลัคนา"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAspects((v) => !v)}
              aria-label={isEn ? "Toggle planetary aspects" : "เปิด/ปิดเส้นมุมสัมพันธ์ดาว"}
              aria-pressed={showAspects}
              className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] transition-colors ${
                showAspects
                  ? "border-[#7CC4FA]/60 bg-[#7CC4FA]/15 text-[#7CC4FA]"
                  : "border-gold/20 bg-navy text-muted"
              }`}
            >
              <GitBranch className="h-3 w-3" />
              <span className="hidden sm:inline">{isEn ? "Aspects" : "มุมดาว"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNakshatraPadas((v) => !v)}
              aria-label={isEn ? "Toggle navamsa divisions" : "เปิด/ปิดเส้นแบ่งนวางค์"}
              aria-pressed={showNakshatraPadas}
              className={`inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] transition-colors ${
                showNakshatraPadas
                  ? "border-gold/50 bg-gold/15 text-gold"
                  : "border-gold/20 bg-navy text-muted"
              }`}
            >
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">{isEn ? "Navamsa" : "นวางค์"}</span>
            </button>
          </div>
        </div>

        {/* Main 9-Layer SVG Canvas (role="group" exposes interactive child buttons to accessibility tree) */}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}
          style={{ fontFamily: FONT_LABEL }}
          className={`block aspect-square h-auto w-full touch-none select-none ${
            isDragging ? "cursor-grabbing" : zoomPercent > 102 ? "cursor-grab" : "cursor-default"
          }`}
          role="group"
          aria-label={
            isEn
              ? `ARMKANGHORA interactive ${modeTitle[mode].en} horoscope observatory`
              : `ผังดวงจักรโหราศาสตร์ไทย ARMKANGHORA (${modeTitle[mode].th})`
          }
        >
          <defs>
            <radialGradient id="obsBg" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#1B2B4B" />
              <stop offset="55%" stopColor="#111A30" />
              <stop offset="100%" stopColor="#0A1020" />
            </radialGradient>
            <linearGradient id="goldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F0D898" />
              <stop offset="45%" stopColor="#D6B66C" />
              <stop offset="100%" stopColor="#9A783D" />
            </linearGradient>
            <radialGradient id="hubBg" cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#1D2B48" />
              <stop offset="100%" stopColor="#0B1120" />
            </radialGradient>
            <radialGradient id="sectorGlow" cx="50%" cy="50%" r="60%">
              <stop offset="0%" stopColor="#D6B66C" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#D6B66C" stopOpacity="0.06" />
            </radialGradient>
            <filter id="softGoldGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {wheelTheme === "classic" ? (
            <g ref={cameraGroupRef} id="observatory-camera">
              <ClassicThaiWheelLayers
                natal={natal}
                transit={transit}
                mode={mode}
                ascSign={ascSign}
                focusedSignIndex={focusedSignIndex}
                focusedPlanetCode={focusedPlanetCode}
                selection={selection}
                showTransit={showTransit}
                isEn={isEn}
                modeLabel={isEn ? modeTitle[mode].en : modeTitle[mode].th}
                onSelect={handleSelect}
              />
            </g>
          ) : (
            <>
              {/* LAYER 1: Background & Celestial Atmosphere (static outside camera group) */}
          <g id="layer-1-atmosphere">
            <rect width={WHEEL_SIZE} height={WHEEL_SIZE} fill="url(#obsBg)" />
            <circle cx={CX} cy={CY} r={366} fill="none" stroke="#D6B66C" strokeOpacity={0.07} strokeWidth={1} />
            <circle cx={CX} cy={CY} r={348} fill="none" stroke="#7CC4FA" strokeOpacity={0.08} strokeWidth={0.8} strokeDasharray="2 6" />
            {BG_STARS.map((st, i) => (
              <circle key={i} cx={st.x} cy={st.y} r={st.r} fill="#F5F0E6" opacity={st.o} />
            ))}
          </g>

          {/* Imperative GSAP Camera Transform Group */}
          <g ref={cameraGroupRef} id="observatory-camera">
            {/* Base instrument disc */}
            <circle cx={CX} cy={CY} r={RADII.outerBezel} fill="#0F172A" stroke="url(#goldBezel)" strokeWidth={4} />
            <circle cx={CX} cy={CY} r={RADII.degreeOuter} fill="#10182C" stroke="#D6B66C" strokeWidth={1} strokeOpacity={0.75} />

            {/* LAYER 2: Outer Degree Scale (0–360°) */}
            <g id="layer-2-degree-scale">
              {Array.from({ length: 180 }, (_, i) => i * 2).map((deg) => {
                const isSign = deg % 30 === 0;
                const isTen = deg % 10 === 0;
                const rIn = isSign ? RADII.degreeInner : isTen ? RADII.degreeInner + 4 : RADII.degreeInner + 9;
                const p1 = polar(rIn, deg);
                const p2 = polar(RADII.degreeOuter, deg);
                return (
                  <line
                    key={deg}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={isSign ? "#F0D898" : isTen ? "#D6B66C" : "#B9B5AD"}
                    strokeWidth={isSign ? 1.5 : isTen ? 0.9 : 0.45}
                    strokeOpacity={isSign ? 0.95 : isTen ? 0.65 : 0.35}
                  />
                );
              })}
              {/* 0°, 30°, ..., 330° degree markers around bezel */}
              {Array.from({ length: 12 }, (_, i) => i * 30).map((deg) => {
                const pt = polar(RADII.outerBezel + 14, deg);
                return (
                  <text
                    key={`deg-${deg}`}
                    x={pt.x}
                    y={pt.y}
                    fill="#D6B66C"
                    fontSize={10.5}
                    fontWeight={400}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    opacity={0.88}
                  >
                    {deg}°
                  </text>
                );
              })}
              <circle cx={CX} cy={CY} r={RADII.degreeInner} fill="none" stroke="url(#goldBezel)" strokeWidth={1.6} />
            </g>

            {/* LAYER 3: Zodiac Ring (12 clickable sectors, Thai + English + symbol) */}
            <g id="layer-3-zodiac-ring">
              {ZODIAC_SIGNS_META.map((sign) => {
                const start = sign.index * 30;
                const end = start + 30;
                const mid = start + 15;
                const isSelected = focusedSignIndex === sign.index;
                const isAscSign = ascSign === sign.index;
                const rot = tangentialTextRotation(mid);
                const flipDir = isTangentialFlipped(mid) ? -1 : 1;
                const zMid = (RADII.zodiacInner + RADII.zodiacOuter) / 2;
                const thPt = polar(zMid + 7 * flipDir, mid);
                const enPt = polar(zMid - 8 * flipDir, mid);
                const bIn = polar(RADII.hubOuter, start);
                const bOut = polar(RADII.zodiacOuter, start);
                return (
                  <g
                    key={sign.index}
                    data-wheel-interactive="true"
                    role="button"
                    tabIndex={0}
                    aria-label={`${sign.th} ${sign.en}`}
                    aria-pressed={selection.kind === "zodiac" && selection.signIndex === sign.index}
                    onClick={() => handleSelect({ kind: "zodiac", signIndex: sign.index })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelect({ kind: "zodiac", signIndex: sign.index });
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <path
                      d={describeSectorPath(RADII.zodiacInner, RADII.zodiacOuter, start, end)}
                      fill={isSelected ? "url(#sectorGlow)" : isAscSign ? "rgba(214,182,108,0.09)" : "#131E38"}
                      fillOpacity={isSelected ? 1 : 0.72}
                      stroke="#D6B66C"
                      strokeWidth={isSelected ? 1.6 : 0.6}
                      strokeOpacity={isSelected ? 0.95 : 0.38}
                    />
                    <line
                      x1={bIn.x}
                      y1={bIn.y}
                      x2={bOut.x}
                      y2={bOut.y}
                      stroke={isAscSign ? "#F0D898" : "#D6B66C"}
                      strokeWidth={isAscSign ? 1.3 : 0.65}
                      strokeOpacity={isAscSign ? 0.75 : 0.3}
                      pointerEvents="none"
                    />
                    {/* Optional delicate constellation star-dot accent in selected zodiac */}
                    {showConstellation && isSelected && (
                      <g opacity={0.65} pointerEvents="none">
                        {[-8, -2, 4, 9].map((off, idx) => {
                          const sp = polar(RADII.zodiacInner + 20 + (idx % 2 === 0 ? 5 : -4), mid + off);
                          return <circle key={idx} cx={sp.x} cy={sp.y} r={1.6} fill="#FFF5D6" />;
                        })}
                      </g>
                    )}
                    <text
                      x={thPt.x}
                      y={thPt.y}
                      fill={isSelected || isAscSign ? "#FFF5D6" : "#F5F0E6"}
                      fontSize={14}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${thPt.x} ${thPt.y})`}
                      pointerEvents="none"
                    >
                      {sign.th}
                    </text>
                    <text
                      x={enPt.x}
                      y={enPt.y}
                      fill={isSelected ? "#F0D898" : "#B9B5AD"}
                      fontSize={7.8}
                      letterSpacing={0.8}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${enPt.x} ${enPt.y})`}
                      pointerEvents="none"
                    >
                      {sign.en.toUpperCase()}
                    </text>
                  </g>
                );
              })}
              <circle cx={CX} cy={CY} r={RADII.zodiacInner} fill="none" stroke="url(#goldBezel)" strokeWidth={1.3} />
            </g>

            {/* LAYER 4: 27 Nakshatra & Adaptive 108-Pada Ring */}
            <g id="layer-4-nakshatra-ring">
              <circle cx={CX} cy={CY} r={RADII.nakshatraInner} fill="none" stroke="#D6B66C" strokeWidth={0.8} strokeOpacity={0.55} />
              <circle cx={CX} cy={CY} r={RADII.padaInner} fill="none" stroke="#D6B66C" strokeWidth={1.0} strokeOpacity={0.65} />
              {NAKSHATRAS.map((nak) => {
                const startLon = (nak.index * 360) / 27;
                const midLon = ((nak.index + 0.5) * 360) / 27;
                const p1 = polar(RADII.padaInner, startLon);
                const p2 = polar(RADII.nakshatraOuter, startLon);
                const rot = tangentialTextRotation(midLon);
                const flipDir = isTangentialFlipped(midLon) ? -1 : 1;
                const nMid = (RADII.nakshatraInner + RADII.nakshatraOuter) / 2;
                const numPt = polar(nMid + 11 * flipDir, midLon);
                const namePt = polar(nMid - 1 * flipDir, midLon);
                const roekPt = polar(nMid - 11 * flipDir, midLon);
                return (
                  <g key={nak.index}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#D6B66C"
                      strokeWidth={0.55}
                      strokeOpacity={0.45}
                    />
                    <text
                      x={numPt.x}
                      y={numPt.y}
                      fill="#D6B66C"
                      fontSize={6.8}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${numPt.x} ${numPt.y})`}
                      opacity={0.8}
                    >
                      {nak.index + 1}
                    </text>
                    <text
                      x={namePt.x}
                      y={namePt.y}
                      fill="#E5DCC5"
                      fontSize={detailLevel === "close" ? 7.8 : 7.0}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${namePt.x} ${namePt.y})`}
                      opacity={0.9}
                    >
                      {nak.th}
                    </text>
                    {/* Adaptive: show ฤกษ์ name only at medium/close zoom to prevent clutter */}
                    {detailLevel !== "overview" && (
                      <text
                        x={roekPt.x}
                        y={roekPt.y}
                        fill="#7CC4FA"
                        fontSize={5.4}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${rot} ${roekPt.x} ${roekPt.y})`}
                        opacity={0.85}
                      >
                        {nak.roek_th}
                      </text>
                    )}
                    {/* 4 Navamsa/Pada subdivisions per Nakshatra (108 Navamsas total, labeled with Thai Navamsa lord 1–7) */}
                    {showPadaLines &&
                      [1, 2, 3, 4].map((pada) => {
                        const cellIndex = nak.index * 4 + (pada - 1);
                        const navamsaSign = cellIndex % 12;
                        const rasiSign = Math.floor(cellIndex / 9);
                        const isVargottama = navamsaSign === rasiSign;
                        const navamsaLordDigit = NAVAMSA_LORD_DIGITS[navamsaSign];
                        const pLon = startLon + ((pada - 1) * (360 / 108));
                        const pmLon = pLon + 360 / 216;
                        const a = polar(RADII.padaInner, pLon);
                        const b = polar(RADII.nakshatraInner, pLon);
                        const mp = polar((RADII.padaInner + RADII.nakshatraInner) / 2, pmLon);
                        return (
                          <g key={pada}>
                            {pada > 1 && (
                              <line
                                x1={a.x}
                                y1={a.y}
                                x2={b.x}
                                y2={b.y}
                                stroke="#B9B5AD"
                                strokeWidth={0.35}
                                strokeOpacity={0.45}
                              />
                            )}
                            {showPadaNumbers && (
                              <text
                                x={mp.x}
                                y={mp.y}
                                fill={isVargottama ? "#6FD195" : "#D6B66C"}
                                fontSize={detailLevel === "close" ? 6.4 : 5.4}
                                fontWeight={isVargottama ? 700 : 600}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${tangentialTextRotation(pmLon)} ${mp.x} ${mp.y})`}
                              >
                                {navamsaLordDigit}
                              </text>
                            )}
                          </g>
                        );
                      })}
                  </g>
                );
              })}
            </g>

            {/* LAYER 4B: 36-Cell Triyang / Drekkana Ring (วงตรียางค์ 36 ช่อง + ลูกพิษ นาค/ครุฑ/สุนัข) */}
            <g id="layer-4b-triyang-ring">
              <circle cx={CX} cy={CY} r={RADII.triyangInner} fill="none" stroke="#D6B66C" strokeWidth={0.95} strokeOpacity={0.65} />
              {Array.from({ length: 36 }, (_, cellIdx) => {
                const signIdx = Math.floor(cellIdx / 3);
                const part = cellIdx % 3;
                const d3Sign = (signIdx + part * 4) % 12;
                const lordDigit = NAVAMSA_LORD_DIGITS[d3Sign];
                const startLon = cellIdx * 10;
                const midLon = startLon + 5;
                const p1 = polar(RADII.triyangInner, startLon);
                const p2 = polar(RADII.triyangOuter, startLon);
                const rot = tangentialTextRotation(midLon);
                const flipDir = isTangentialFlipped(midLon) ? -1 : 1;
                const poison = POISON_TRIYANG[cellIdx];
                const tMid = (RADII.triyangInner + RADII.triyangOuter) / 2;
                const numPt = polar(poison ? tMid + 3.6 * flipDir : tMid, midLon);
                const poisonPt = polar(tMid - 4.4 * flipDir, midLon);
                return (
                  <g key={`tri-${cellIdx}`}>
                    <line
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#D6B66C"
                      strokeWidth={part === 0 ? 0.85 : 0.4}
                      strokeOpacity={part === 0 ? 0.65 : 0.35}
                    />
                    <text
                      x={numPt.x}
                      y={numPt.y}
                      fill={poison ? poison.color : "#E5DCC5"}
                      fontSize={detailLevel === "close" ? 7.6 : 6.8}
                      fontWeight={poison ? 700 : 600}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${numPt.x} ${numPt.y})`}
                    >
                      {lordDigit}
                    </text>
                    {poison && (
                      <text
                        x={poisonPt.x}
                        y={poisonPt.y}
                        fill={poison.color}
                        fontSize={detailLevel === "close" ? 5.2 : 4.4}
                        fontWeight={600}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        transform={`rotate(${rot} ${poisonPt.x} ${poisonPt.y})`}
                      >
                        {poison.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {/* LAYER 5: 12-House Ring (clickable ตนุ–วินาศ) */}
            <g id="layer-5-house-ring">
              <circle cx={CX} cy={CY} r={RADII.houseInner} fill="#0D1629" stroke="url(#goldBezel)" strokeWidth={1.3} />
              {ZODIAC_SIGNS_META.map((sign) => {
                const start = sign.index * 30;
                const end = start + 30;
                const mid = start + 15;
                const houseNum = ascSign !== null ? ((sign.index - ascSign + 12) % 12) + 1 : sign.index + 1;
                const hMeta = HOUSES_META[houseNum - 1];
                const isSelected = selection.kind === "house" && selection.houseNumber === houseNum;
                const pt = polar((RADII.houseOuter + RADII.houseInner) / 2, mid);
                const rot = tangentialTextRotation(mid);
                return (
                  <g
                    key={`house-${sign.index}`}
                    data-wheel-interactive="true"
                    role="button"
                    tabIndex={0}
                    aria-label={`${hMeta.th} ${hMeta.en}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelect({ kind: "house", houseNumber: houseNum })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelect({ kind: "house", houseNumber: houseNum });
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    <path
                      d={describeSectorPath(RADII.houseInner, RADII.houseOuter, start, end)}
                      fill={isSelected ? "rgba(214,182,108,0.22)" : "#15223C"}
                      fillOpacity={isSelected ? 1 : 0.78}
                      stroke="#D6B66C"
                      strokeWidth={isSelected ? 1.4 : 0.5}
                      strokeOpacity={isSelected ? 0.95 : 0.45}
                    />
                    <text
                      x={pt.x}
                      y={pt.y}
                      fill={isSelected ? "#FFF5D6" : ascSign !== null ? "#D6C8A4" : "#7B879E"}
                      fontSize={9.5}
                      fontWeight={isSelected ? 700 : 500}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${rot} ${pt.x} ${pt.y})`}
                      pointerEvents="none"
                    >
                      {hMeta.th}
                    </text>
                  </g>
                );
              })}
              {/* Optional Bhava cusp dashed lines */}
              {mode === "bhava" &&
                natal.houses.map((h) => {
                  const p1 = polar(RADII.hubOuter, h.cusp_longitude);
                  const p2 = polar(RADII.houseInner, h.cusp_longitude);
                  return (
                    <line
                      key={`bhava-${h.house_number}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke="#7EE0E0"
                      strokeWidth={0.9}
                      strokeDasharray="3 3"
                      strokeOpacity={0.65}
                    />
                  );
                })}
            </g>

            {/* LAYER 7: Aspect Connections (drawn underneath planetary medallions) */}
            {showAspects && (mode === "rasi" || mode === "bhava") && (
              <g id="layer-7-aspects">
                <circle cx={CX} cy={CY} r={RADII.aspectRing} fill="none" stroke="#D6B66C" strokeOpacity={0.18} strokeWidth={0.7} />
                {aspects.map((a, idx) => {
                  const ma = natalMarkers.find((m) => m.id === a.planet_a);
                  const mb = natalMarkers.find((m) => m.id === a.planet_b);
                  if (!ma || !mb) return null;
                  const pa = polar(RADII.aspectRing, ma.lon);
                  const pb = polar(RADII.aspectRing, mb.lon);
                  const isHighlighted =
                    focusedPlanetCode === null ||
                    a.planet_a === focusedPlanetCode ||
                    a.planet_b === focusedPlanetCode;
                  return (
                    <line
                      key={idx}
                      x1={pa.x}
                      y1={pa.y}
                      x2={pb.x}
                      y2={pb.y}
                      stroke={ASPECT_COLORS[a.type]}
                      strokeWidth={focusedPlanetCode && isHighlighted ? 1.5 : 0.75}
                      strokeOpacity={
                        focusedPlanetCode
                          ? isHighlighted
                            ? 0.9
                            : 0.1
                          : Math.max(0.22, 0.55 - a.orb * 0.04)
                      }
                    />
                  );
                })}
              </g>
            )}

            {/* LAYER 9: Interactive Selection & Focus Overlay (drawn underneath planet medallions) */}
            <g id="layer-9-focus-overlay" pointerEvents="none">
              {focusedSignIndex !== null && (
                <path
                  d={describeSectorPath(
                    RADII.hubOuter,
                    RADII.zodiacOuter,
                    focusedSignIndex * 30,
                    focusedSignIndex * 30 + 30
                  )}
                  fill="rgba(214,182,108,0.05)"
                  stroke="#F5D98E"
                  strokeWidth={2}
                  filter="url(#softGoldGlow)"
                />
              )}
            </g>

            {/* LAYER 6: Planetary Positions (Natal + Transit medallions) */}
            <g id="layer-6-planets">
              {/* Transit outer markers */}
              {transitMarkers.map((tm) => {
                const pt = polar(RADII.transitOrbit, tm.displayLon);
                return (
                  <g key={`tr-${tm.id}`} pointerEvents="none">
                    <circle cx={pt.x} cy={pt.y} r={9.5} fill="#0F1C34" stroke="#7CC4FA" strokeWidth={1.1} />
                    <text
                      x={pt.x}
                      y={pt.y + 1}
                      fill="#7CC4FA"
                      fontFamily={FONT_NUMERAL}
                      fontSize={11.5}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {tm.planet.thai_numeral}
                    </text>
                  </g>
                );
              })}

              {/* Natal clickable medallions */}
              {natalMarkers.map((nm) => {
                const p = nm.planet;
                const meta = PLANETS_META[p.code];
                const isSelected = focusedPlanetCode === p.code;
                const pt = polar(RADII.natalOrbit, nm.displayLon);
                const housePt = polar(RADII.houseInner, nm.lon);
                const padaOuterPt = polar(RADII.nakshatraInner, nm.lon);
                const degPt = polar(RADII.natalOrbit + 19, nm.displayLon);
                return (
                  <g
                    key={`nt-${p.code}`}
                    data-wheel-interactive="true"
                    data-planet-code={p.code}
                    role="button"
                    tabIndex={0}
                    aria-label={`${p.name_th} ${p.name_en} ${p.dms.short}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelect({ kind: "planet", code: p.code })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelect({ kind: "planet", code: p.code });
                      }
                    }}
                    className="cursor-pointer outline-none"
                  >
                    {/* True longitude pointer spanning all the way across House + Pada/Navamsa (1–4) rings */}
                    <polyline
                      points={`${pt.x.toFixed(2)},${pt.y.toFixed(2)} ${housePt.x.toFixed(2)},${housePt.y.toFixed(2)} ${padaOuterPt.x.toFixed(2)},${padaOuterPt.y.toFixed(2)}`}
                      fill="none"
                      stroke={meta.color}
                      strokeWidth={isSelected ? 1.6 : 0.9}
                      strokeOpacity={isSelected ? 0.95 : 0.65}
                    />
                    <circle cx={padaOuterPt.x} cy={padaOuterPt.y} r={isSelected ? 2.8 : 2.1} fill={meta.color} />
                    {/* Medallion */}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 15 : 12.5}
                      fill={isSelected ? meta.color : "#142038"}
                      stroke={meta.color}
                      strokeWidth={isSelected ? 2 : 1.3}
                      filter={isSelected ? "url(#softGoldGlow)" : undefined}
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 1.2}
                      fill={isSelected ? "#0B1120" : "#FFF8E7"}
                      fontFamily={FONT_NUMERAL}
                      fontSize={isSelected ? 16 : 14.5}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {p.thai_numeral}
                    </text>
                    {p.is_retrograde && (
                      <circle cx={pt.x + 9} cy={pt.y - 9} r={4.2} fill="#D97706" stroke="#0B1120" strokeWidth={0.8} />
                    )}
                    {/* Adaptive degree annotation at medium/close zoom or when selected */}
                    {(detailLevel !== "overview" || isSelected) && (
                      <text
                        x={degPt.x}
                        y={degPt.y}
                        fill="#FFF5D6"
                        fontSize={detailLevel === "close" ? 7.2 : 6.4}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        opacity={0.95}
                      >
                        {p.dms.short}
                        {p.is_retrograde ? "พ" : ""}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>

            {/* LAYER 8: Ascendant Indicator (ลั) + Luxury Central Astrolabe Hub */}
            <g id="layer-8-ascendant-hub">
              {asc && ascEffectiveLon !== null && (
                <g
                  data-wheel-interactive="true"
                  role="button"
                  tabIndex={0}
                  aria-label={isEn ? "Ascendant" : "ลัคนา"}
                  aria-pressed={selection.kind === "ascendant"}
                  onClick={() => handleSelect({ kind: "ascendant" })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelect({ kind: "ascendant" });
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {(() => {
                    const pIn = polar(RADII.hubOuter, ascEffectiveLon);
                    const pOut = polar(RADII.nakshatraInner, ascEffectiveLon);
                    const badge = polar(RADII.natalOrbit - 26, ascEffectiveLon);
                    return (
                      <>
                        <line
                          x1={pIn.x}
                          y1={pIn.y}
                          x2={pOut.x}
                          y2={pOut.y}
                          stroke="#F0D898"
                          strokeWidth={1.8}
                          strokeOpacity={0.92}
                          filter="url(#softGoldGlow)"
                        />
                        <circle cx={pOut.x} cy={pOut.y} r={3} fill="#F0D898" filter="url(#softGoldGlow)" />
                        <circle
                          cx={badge.x}
                          cy={badge.y}
                          r={14.5}
                          fill="#F5F0E6"
                          stroke="#D6B66C"
                          strokeWidth={1.8}
                          filter="url(#softGoldGlow)"
                        />
                        <image
                          href="/images/astrology/lagna-glyph.png"
                          x={badge.x - 10.5}
                          y={badge.y - 10.5}
                          width={21}
                          height={21}
                          preserveAspectRatio="xMidYMid meet"
                        />
                      </>
                    );
                  })()}
                </g>
              )}

              {/* Subtle animated gear ring around central hub (CSS slow spin, respects reduced motion) */}
              <g className="origin-center motion-safe:animate-[spin_90s_linear_infinite]" style={{ transformOrigin: `${CX}px ${CY}px` }}>
                <circle cx={CX} cy={CY} r={RADII.hubOuter + 4} fill="none" stroke="#D6B66C" strokeWidth={1.4} strokeDasharray="3 5" strokeOpacity={0.65} />
              </g>
              <circle cx={CX} cy={CY} r={RADII.hubOuter} fill="url(#hubBg)" stroke="url(#goldBezel)" strokeWidth={3} />
              <circle cx={CX} cy={CY} r={RADII.hubInner} fill="none" stroke="#D6B66C" strokeWidth={1} strokeOpacity={0.55} />
              <text x={CX} y={CY - 20} fill="#D6B66C" fontSize={11.5} fontWeight={700} letterSpacing={0.6} textAnchor="middle">
                {isEn ? modeTitle[mode].en : modeTitle[mode].th}
              </text>
              <text x={CX} y={CY + 4} fill="#FFF8E7" fontSize={21} fontWeight={700} textAnchor="middle">
                {asc ? asc.dms.short : "—"}
              </text>
              <text x={CX} y={CY + 24} fill="#C9B990" fontSize={11} fontWeight={700} textAnchor="middle">
                {asc
                  ? isEn
                    ? ZODIAC_SIGNS_META[asc.sign_index].en
                    : `ลัคนา${ZODIAC_SIGNS_META[asc.sign_index].th}`
                  : isEn
                    ? "No Ascendant"
                    : "ไม่ระบุเวลา"}
              </text>
            </g>

          </g>
            </>
          )}
        </svg>

        {/* Bottom Legend Footer Bar (in-flow below SVG — never crosses wheel arc or zoomed lines) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gold/15 bg-[#0D1528]/95 px-3 py-2 text-[10px] text-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span>● {isEn ? "Natal" : "ดาวกำเนิด"}</span>
            {transit && showTransit && <span className="text-[#7CC4FA]">● {isEn ? "Transit" : "ดาวจร"}</span>}
            <span className="text-amber-300">● {isEn ? "Retrograde (พ)" : "พักร์ (พ)"}</span>
          </div>
          <span className="hidden sm:inline">
            {isEn ? "Scroll to zoom · Drag to pan · Click to focus" : "เลื่อนเมาส์เพื่อซูม · ลากเพื่อเลื่อน · คลิกเพื่อโฟกัส"}
          </span>
        </div>
      </div>

      {/* Right: Fixed Contextual Telemetry & Inspector Panel (0px layout shift) */}
      <aside
        data-testid="wheel-inspector-panel"
        className="flex min-h-[380px] flex-col justify-between rounded-2xl border border-gold/25 bg-[#121C33]/85 p-4 backdrop-blur-md lg:col-span-4 lg:p-5"
      >
        <WheelInspectorPanel
          natal={natal}
          aspects={aspects}
          selection={selection}
          method={method}
          onSelect={handleSelect}
          onReset={handleReset}
          locale={locale}
        />
        <div className="mt-4 flex items-center justify-between border-t border-gold/15 pt-3">
          <button
            type="button"
            onClick={() => setShowConstellation((v) => !v)}
            className="text-[11px] text-muted hover:text-gold"
          >
            {showConstellation
              ? isEn
                ? "✦ Constellation marker: ON"
                : "✦ จุดดาวกลุ่มราศี: เปิด"
              : isEn
                ? "✦ Constellation marker: OFF"
                : "✦ จุดดาวกลุ่มราศี: ปิด"}
          </button>
          {zoomPercent > 102 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-[11px] text-gold hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              {isEn ? "Reset" : "รีเซ็ต"}
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
