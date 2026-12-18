"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { HoraryChartData } from "../types";
import type { Locale } from "@/types";

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeSectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngle: number,
  endAngle: number
) {
  const p1 = polarToCartesian(cx, cy, rOuter, endAngle);
  const p2 = polarToCartesian(cx, cy, rOuter, startAngle);
  const p3 = polarToCartesian(cx, cy, rInner, startAngle);
  const p4 = polarToCartesian(cx, cy, rInner, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

export function HoraryChartSvg({
  chart,
  locale,
}: {
  chart: HoraryChartData;
  locale: Locale;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number>(chart.active_sector_index);
  const cx = 220;
  const cy = 220;
  const rOuter = 188;
  const rInner = 82;
  const count = chart.sectors.length || 8;
  const step = 360 / count;
  const selected = chart.sectors[selectedIdx] ?? chart.sectors[chart.active_sector_index];

  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[440px]"
      >
        <svg
          viewBox="0 0 440 440"
          role="img"
          aria-label={
            locale === "en"
              ? `Horary 8-period dial highlighting ${chart.center_label_en}`
              : `แผนผังดวงยาม 8 ช่วง เน้น${chart.center_label_th}`
          }
          className="h-auto w-full drop-shadow-2xl"
        >
          {/* Outer celestial ring */}
          <circle cx={cx} cy={cy} r={206} fill="none" stroke="#D6B66C" strokeOpacity="0.25" strokeWidth="1" />
          <circle cx={cx} cy={cy} r={198} fill="none" stroke="#D6B66C" strokeOpacity="0.4" strokeWidth="0.75" strokeDasharray="2 5" />

          {/* Cardinal ticks */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const a = polarToCartesian(cx, cy, 194, deg);
            const b = polarToCartesian(cx, cy, 208, deg);
            return (
              <line key={deg} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#D6B66C" strokeOpacity="0.55" strokeWidth="1" />
            );
          })}

          {/* 8 Interactive Sectors */}
          {chart.sectors.map((sector, i) => {
            const start = i * step;
            const end = (i + 1) * step;
            const mid = start + step / 2;
            const labelPos = polarToCartesian(cx, cy, 148, mid);
            const timePos = polarToCartesian(cx, cy, 126, mid);
            const isSelected = i === selectedIdx;
            const isActive = sector.is_active;

            return (
              <g
                key={sector.index}
                role="button"
                tabIndex={0}
                aria-label={`${locale === "en" ? sector.label_en : sector.label_th} ${sector.time_window}`}
                onClick={() => setSelectedIdx(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedIdx(i);
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <path
                  d={describeSectorPath(cx, cy, rInner, rOuter, start + 0.8, end - 0.8)}
                  fill={isActive ? "rgba(214, 182, 108, 0.24)" : isSelected ? "rgba(30, 45, 75, 0.95)" : "#17233B"}
                  stroke={isActive ? "#D6B66C" : isSelected ? "#E8CF92" : "rgba(214, 182, 108, 0.28)"}
                  strokeWidth={isActive || isSelected ? 1.8 : 0.9}
                  className="transition-colors duration-200 hover:fill-[#1E2D4B]"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y - 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isActive ? "#F3E2B3" : "#F8F5EF"}
                  fontSize="12"
                  fontWeight={isActive ? "600" : "500"}
                >
                  {locale === "en" ? `P${i + 1}` : `ยาม ${i + 1}`}
                </text>
                <text
                  x={timePos.x}
                  y={timePos.y + 4}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isActive ? "#D6B66C" : "#B9B5AD"}
                  fontSize="9"
                >
                  {sector.time_window.split("–")[0]}
                </text>
              </g>
            );
          })}

          {/* Center medallion */}
          <circle cx={cx} cy={cy} r={76} fill="#10182C" stroke="#D6B66C" strokeWidth="1.5" />
          <circle cx={cx} cy={cy} r={68} fill="none" stroke="#D6B66C" strokeOpacity="0.35" strokeWidth="0.75" strokeDasharray="2 3" />
          <text x={cx} y={cy - 10} textAnchor="middle" fill="#D6B66C" fontSize="16" fontWeight="600">
            {locale === "en" ? chart.center_label_en : chart.center_label_th}
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" fill="#B9B5AD" fontSize="10.5">
            {locale === "en" ? chart.center_sub_en : chart.center_sub_th}
          </text>
          <path
            d={`M ${cx} ${cy - 44} L ${cx + 4} ${cy - 34} L ${cx + 14} ${cy - 30} L ${cx + 4} ${cy - 26} L ${cx} ${cy - 16} L ${cx - 4} ${cy - 26} L ${cx - 14} ${cy - 30} L ${cx - 4} ${cy - 34} Z`}
            fill="#D6B66C"
            fillOpacity="0.65"
          />
        </svg>
      </motion.div>

      {/* Interactive sector explanation */}
      {selected && (
        <div className="mt-4 w-full max-w-md rounded-2xl border border-gold/25 bg-navy/85 p-4 text-center text-xs sm:text-sm">
          <p className="font-semibold text-gold">
            {locale === "en" ? selected.label_en : selected.label_th} · {selected.time_window}{" "}
            {selected.is_active && (
              <span className="ml-1.5 rounded-full bg-gold/20 px-2 py-0.5 text-[10px] text-gold-light">
                {locale === "en" ? "Active" : "ยามปัจจุบัน"}
              </span>
            )}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            {locale === "en" ? selected.detail_en : selected.detail_th}
          </p>
        </div>
      )}
    </div>
  );
}
