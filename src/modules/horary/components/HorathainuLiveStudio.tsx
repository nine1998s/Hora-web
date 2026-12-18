"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  Moon,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import {
  decodePlanets,
  formatCountdown,
  getHoraLive,
  getHoraManual,
  HOUSES,
  HOUSES_EN,
  mod,
  SIGNS,
  SIGNS_EN,
  toThaiDigits,
  WEEKDAYS_EN,
  WEEKDAYS_TH,
  type HoraResult,
  type RingMode,
} from "../../../../hora-engine.mjs";
import { HORATHAINU_DATA, HORATHAINU_STATS } from "../data";
import { HorathainuWheel } from "./HorathainuWheel";
import { localePath } from "@/lib/i18n";
import type { Locale } from "@/types";

export function HorathainuLiveStudio({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [mode, setMode] = useState<"LIVE" | "MANUAL">("LIVE");
  const [ringMode, setRingMode] = useState<RingMode>("time");
  const [hora, setHora] = useState<HoraResult>(() => getHoraLive(new Date(), HORATHAINU_DATA));
  const [selectedCell, setSelectedCell] = useState<number>(() => hora.activeCell);

  // Manual controls
  const [manualDay, setManualDay] = useState<number>(() => hora.day);
  const [manualTime, setManualTime] = useState<string>(() => hora.timeStr);
  const [manualError, setManualError] = useState<string | null>(null);

  // Recalculate from actual current Date (never accumulated increments)
  const refreshLive = useCallback(() => {
    const next = getHoraLive(new Date(), HORATHAINU_DATA);
    setHora((prev) => {
      if (prev.activeCell !== next.activeCell || prev.chartIndex !== next.chartIndex) {
        setSelectedCell(next.activeCell);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (mode !== "LIVE") return;
    const timer = window.setInterval(refreshLive, 1000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") refreshLive();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [mode, refreshLive]);

  function applyManual(day: number, timeStr: string) {
    try {
      const next = getHoraManual(day, timeStr, HORATHAINU_DATA);
      setManualError(null);
      setHora(next);
      setSelectedCell(next.activeCell);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : "Invalid time");
    }
  }

  function switchToManual() {
    setMode("MANUAL");
    setManualDay(hora.day);
    setManualTime(hora.timeStr);
    setManualError(null);
  }

  function switchToLive() {
    setMode("LIVE");
    setManualError(null);
    const next = getHoraLive(new Date(), HORATHAINU_DATA);
    setHora(next);
    setSelectedCell(next.activeCell);
  }

  const inspectedPlanets = decodePlanets(hora.chart.cells[selectedCell]);
  const inspectedHouseIdx = mod(selectedCell - hora.asc, 12);

  return (
    <div className="space-y-8">
      {/* Top Control Bar: LIVE/MANUAL + Ring Mode */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gold/25 bg-deep-blue/90 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-2" role="group" aria-label="Calculation mode">
          <button
            type="button"
            aria-pressed={mode === "LIVE"}
            onClick={switchToLive}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === "LIVE"
                ? "bg-gold text-navy shadow-md shadow-gold/20"
                : "border border-gold/25 bg-navy text-muted hover:text-cream"
            }`}
          >
            <Radio className={`h-4 w-4 ${mode === "LIVE" ? "animate-pulse" : ""}`} aria-hidden="true" />
            LIVE ({isEn ? "Bangkok" : "เวลาไทย"})
          </button>
          <button
            type="button"
            aria-pressed={mode === "MANUAL"}
            onClick={switchToManual}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-xs font-semibold transition-colors sm:text-sm ${
              mode === "MANUAL"
                ? "bg-gold text-navy shadow-md shadow-gold/20"
                : "border border-gold/25 bg-navy text-muted hover:text-cream"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            MANUAL
          </button>
        </div>

        {/* Outer Ring Mode Selector */}
        <div className="flex items-center gap-1.5 rounded-full border border-gold/20 bg-navy p-1" role="group" aria-label="Outer ring mode">
          {(
            [
              ["time", isEn ? "Time" : "เวลา"],
              ["zodiac", isEn ? "Zodiac" : "ราศี"],
              ["house", isEn ? "House" : "เรือนภพ"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={ringMode === key}
              onClick={() => setRingMode(key)}
              className={`min-h-9 rounded-full px-4 text-xs font-medium transition-colors ${
                ringMode === key ? "bg-deep-blue text-gold ring-1 ring-gold/40" : "text-muted hover:text-cream"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Controls Drawer */}
      {mode === "MANUAL" && (
        <div className="rounded-2xl border border-gold/30 bg-deep-blue p-5">
          <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
            <div className="sm:col-span-4">
              <label htmlFor="m-day" className="block text-xs font-medium text-gold">
                {isEn ? "Astrological Weekday (Direct — no day subtracted)" : "วันประจำยาม (ใช้ตรงตามที่เลือก ไม่ลบวันซ้ำ)"}
              </label>
              <select
                id="m-day"
                value={manualDay}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setManualDay(d);
                  applyManual(d, manualTime);
                }}
                className="mt-1.5 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 text-sm text-cream"
              >
                {WEEKDAYS_TH.map((th, i) => (
                  <option key={i} value={i}>
                    {isEn ? WEEKDAYS_EN[i] : `วัน${th}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="m-time" className="block text-xs font-medium text-gold">
                {isEn ? "Time (HH:MM, HH:MM:SS, or HH.MM.SS)" : "เวลา (HH:MM, HH:MM:SS หรือ HH.MM.SS)"}
              </label>
              <input
                id="m-time"
                type="text"
                value={manualTime}
                onChange={(e) => {
                  const v = e.target.value;
                  setManualTime(v);
                  if (/^\d{1,2}[:.]\d{2}([:.]\d{2})?$/.test(v.trim())) {
                    applyManual(manualDay, v);
                  }
                }}
                placeholder="06:00:01"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-gold/25 bg-navy px-3 font-mono text-sm text-cream"
              />
            </div>
            <div className="flex gap-2 sm:col-span-3">
              <button
                type="button"
                onClick={() => applyManual(manualDay, manualTime)}
                className="min-h-11 flex-1 rounded-full bg-gold px-4 text-xs font-semibold text-navy hover:bg-gold-light"
              >
                {isEn ? "Apply" : "คำนวณ"}
              </button>
              <button
                type="button"
                onClick={switchToLive}
                className="inline-flex min-h-11 items-center gap-1 rounded-full border border-gold/30 px-4 text-xs text-cream hover:border-gold hover:text-gold"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                LIVE
              </button>
            </div>
          </div>
          {manualError && (
            <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {manualError}
            </p>
          )}
        </div>
      )}

      {/* Main Split: 12-Cell Wheel + Panels */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col items-center rounded-3xl border border-gold/20 bg-deep-blue/65 p-5 sm:p-8 lg:col-span-7">
          <HorathainuWheel
            hora={hora}
            ringMode={ringMode}
            selectedCell={selectedCell}
            onSelectCell={setSelectedCell}
            locale={locale}
          />
          <p className="mt-4 text-center text-xs text-muted">
            {isEn
              ? "Click any cell on the wheel to inspect its zodiac sign, house, end time, and planetary positions. Counter-clockwise from Aries (top)."
              : "คลิกที่ช่องใดก็ได้บนจักรราศีเพื่อดูรายละเอียดราศี เรือนภพ เวลาสิ้นสุด และพระเคราะห์ (เมษอยู่ด้านบน นับทวนเข็มนาฬิกา)"}
          </p>
        </div>

        <div className="space-y-5 lg:col-span-5">
          {/* Live Clock & Countdown */}
          <div className="rounded-2xl border border-gold/25 bg-deep-blue p-6">
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5 text-gold">
                <Clock className="h-4 w-4" aria-hidden="true" />
                {isEn ? "Thailand Time (Asia/Bangkok)" : "เวลาประเทศไทย (Asia/Bangkok)"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-navy px-2.5 py-0.5 text-gold">
                {hora.isDaytime ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                {isEn ? hora.periodEn : hora.period}
              </span>
            </div>
            <p suppressHydrationWarning className="mt-3 font-mono text-4xl font-bold tracking-wider text-cream">
              {hora.timeStr}
            </p>
            <p className="mt-1 text-sm text-gold">
              {isEn
                ? `${hora.dayNameEn} · Yam ${hora.yam} (${hora.yamStart}–${hora.yamEnd})`
                : `วัน${hora.dayNameTh} · ยามที่ ${hora.yam} (${hora.yamStart}–${hora.yamEnd} น.)`}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gold/15 pt-4 text-xs">
              <div className="rounded-xl bg-navy/70 p-3">
                <p className="text-muted">{isEn ? "Next Cell In" : "เปลี่ยนช่องใน"}</p>
                <p suppressHydrationWarning className="mt-1 font-mono text-lg font-semibold text-gold">
                  {formatCountdown(hora.secondsToNextCell)}
                </p>
              </div>
              <div className="rounded-xl bg-navy/70 p-3">
                <p className="text-muted">{isEn ? "Next Yam In" : "เปลี่ยนยามใน"}</p>
                <p suppressHydrationWarning className="mt-1 font-mono text-lg font-semibold text-cream">
                  {formatCountdown(hora.secondsToNextYam)}
                </p>
              </div>
            </div>
          </div>

          {/* Active / Selected Cell Planetary Panel */}
          <div className="rounded-2xl border border-gold/25 bg-deep-blue p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-cream">
                {selectedCell === hora.activeCell
                  ? isEn
                    ? "Active Time Cell"
                    : "ช่องเวลาปัจจุบัน (Active Cell)"
                  : isEn
                    ? "Inspected Cell"
                    : "ช่องที่กำลังตรวจสอบ"}
              </h2>
              {selectedCell === hora.asc && (
                <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-semibold text-gold">
                  {isEn ? "Ascendant (ลั)" : "ลัคนา (ลั)"}
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
              <span className="rounded-full border border-gold/20 bg-navy px-3 py-1 text-cream">
                {isEn ? SIGNS_EN[selectedCell] : `ราศี${SIGNS[selectedCell]}`}
              </span>
              <span className="rounded-full border border-gold/20 bg-navy px-3 py-1 text-cream">
                {isEn ? HOUSES_EN[inspectedHouseIdx] : `ภพ${HOUSES[inspectedHouseIdx]}`}
              </span>
              <span className="rounded-full border border-gold/20 bg-navy px-3 py-1 font-mono text-gold">
                → {hora.chart.sourceTimes[selectedCell]}
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs text-muted">
                {isEn ? "Planets in this cell" : "พระเคราะห์ในช่องนี้"}:{" "}
                <span className="font-mono text-gold">
                  {hora.chart.cells[selectedCell] ? toThaiDigits(hora.chart.cells[selectedCell]) : isEn ? "None" : "ไม่มีดาว"}
                </span>
              </p>
              {inspectedPlanets.length > 0 ? (
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {inspectedPlanets.map((p) => (
                    <li
                      key={p.digit}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gold/25 bg-navy px-3 py-1.5 text-xs text-cream"
                    >
                      <span className="text-base font-bold text-gold">{p.thaiNumeral}</span>
                      <span>{isEn ? p.name_en : p.name_th}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-xs text-muted/80">
                  {isEn ? "Empty cell (no planetary digit)." : "ช่องว่าง (ไม่มีดาวสถิตในช่องนี้)"}
                </p>
              )}
            </div>

            <p className="mt-4 border-t border-gold/10 pt-3 text-xs text-muted">
              {isEn ? "Chart Ascendant:" : "ลัคนาประจำยาม:"}{" "}
              <span className="font-semibold text-gold">
                {isEn ? hora.ascSignEn : `ราศี${hora.ascSignTh}`} (index {hora.asc})
              </span>
            </p>
          </div>

          {/* Calculation Status & Data Validation */}
          <div className="rounded-2xl border border-gold/15 bg-navy/75 p-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {isEn ? "Verified Database Loaded" : "ฐานข้อมูลต้นฉบับตรวจสอบแล้ว"}
              </span>
              <span className="font-mono text-muted">v{hora.version}</span>
            </div>
            <p className="mt-1.5 text-muted">
              {HORATHAINU_STATS.weekdays} × {HORATHAINU_STATS.yamsPerDay} = {HORATHAINU_STATS.totalCharts}{" "}
              {isEn ? "charts" : "ดวง"} · {HORATHAINU_STATS.totalCells.toLocaleString()}{" "}
              {isEn ? "cells" : "ช่อง"} ·{" "}
              {isEn ? "Boundary: 06:00:01" : "ขอบเขตวัน: 06:00:01"}
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px] text-muted">
              <div className="rounded-lg bg-deep-blue px-2.5 py-1.5">
                chartIndex: <span className="text-gold">{hora.chartIndex}</span>
              </div>
              <div className="rounded-lg bg-deep-blue px-2.5 py-1.5">
                day/idx: <span className="text-cream">{hora.day}/{hora.idx}</span>
              </div>
              <div className="rounded-lg bg-deep-blue px-2.5 py-1.5">
                k/cell: <span className="text-cream">{hora.k}/{hora.activeCell}</span>
              </div>
            </div>
          </div>

          {/* Consultation CTA */}
          <Link
            href={localePath(locale, "/booking?service=horathainu-horary")}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-navy shadow-lg shadow-gold/20 transition-colors hover:bg-gold-light"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            {isEn ? "Book a Private Horathainu Reading" : "จองคิวอ่านดวงยามโหรทายหนูส่วนตัว"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
