"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  decodePlanets,
  formatCountdown,
  formatSecColon,
  getHoraLive,
  getHoraManual,
  mod,
  toThaiDigits,
  WEEKDAYS_EN,
  WEEKDAYS_TH,
  type HoraResult,
  type RingMode,
} from "../../../../hora-engine.mjs";
import { HORATHAINU_DATA } from "../data";
import { HorathainuWheel } from "./HorathainuWheel";
import type { Locale } from "@/types";

const FONT_CHARM = "var(--font-charm), serif";
const FONT_SARABUN = "var(--font-sarabun), 'TH SarabunPSK', sans-serif";

function formatThaiBeDate(dateStr: string | null, dayNameTh: string): string {
  if (!dateStr) return `วัน${dayNameTh} · เวลาไทย`;
  const [y, m, d] = dateStr.split("-");
  const beYear = Number(y) + 543;
  return `วัน${dayNameTh} ${d}/${m}/${beYear} · เวลาไทย`;
}

function formatYamRange(startSec: number, endSec: number): string {
  // e.g. 15:01 – 16:30 น. (displaying +1 min on start to match V2.6 FINAL banner convention)
  const sMin = Math.floor(mod(startSec + 59, 86400) / 60);
  const eMin = Math.floor(mod(endSec, 86400) / 60);
  const fmt = (mins: number) =>
    `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
  return `${fmt(sMin)} – ${fmt(eMin)} น.`;
}

function secToTimeInput(totalSec: number): string {
  const s = mod(totalSec, 86400);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function HorathainuLiveStudio({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const [mode, setMode] = useState<"LIVE" | "MANUAL">("LIVE");
  const [ringMode, setRingMode] = useState<RingMode>("time");
  const [highlightActive, setHighlightActive] = useState(true);
  const [hora, setHora] = useState<HoraResult>(() => getHoraLive(new Date(), HORATHAINU_DATA));

  // Manual state synced from current hora
  const [manualDay, setManualDay] = useState<number>(() => hora.day);
  const [manualTime, setManualTime] = useState<string>(() => hora.timeStr);
  const [manualError, setManualError] = useState<string | null>(null);

  const isLive = mode === "LIVE";

  const refreshLive = useCallback(() => {
    const next = getHoraLive(new Date(), HORATHAINU_DATA);
    setHora(next);
    setManualDay(next.day);
    setManualTime(next.timeStr);
  }, []);

  useEffect(() => {
    if (!isLive) return;
    const timer = window.setInterval(refreshLive, 1000);
    const onVis = () => {
      if (document.visibilityState === "visible") refreshLive();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [isLive, refreshLive]);

  const applyManual = (dayVal: number, timeVal: string) => {
    try {
      const next = getHoraManual(dayVal, timeVal, HORATHAINU_DATA);
      setHora(next);
      setManualDay(dayVal);
      setManualTime(next.timeStr);
      setManualError(null);
    } catch (err) {
      setManualError(err instanceof Error ? err.message : "รูปแบบเวลาไม่ถูกต้อง");
    }
  };

  const switchToLive = () => {
    setMode("LIVE");
    setManualError(null);
    refreshLive();
  };

  const switchToManual = () => {
    setMode("MANUAL");
    setManualDay(hora.day);
    setManualTime(hora.timeStr);
    setManualError(null);
  };

  const selectYamIdx = (targetIdx: number, targetOffset = hora.offset) => {
    if (isLive) return;
    const normIdx = mod(targetIdx, 16);
    const totalSec = mod(21601 + normIdx * 5400 + targetOffset, 86400);
    applyManual(manualDay, secToTimeInput(totalSec));
  };

  const stepYam = (delta: number) => {
    if (isLive) return;
    const nextIdx = hora.idx + delta;
    const dayShift = nextIdx < 0 ? -1 : nextIdx >= 16 ? 1 : 0;
    const nextDay = mod(manualDay + dayShift, 7);
    const normIdx = mod(nextIdx, 16);
    const totalSec = mod(21601 + normIdx * 5400 + hora.offset, 86400);
    applyManual(nextDay, secToTimeInput(totalSec));
  };

  const selectCellInManual = (cellIdx: number) => {
    if (isLive) return;
    const k = mod(cellIdx - hora.first, 12);
    const totalSec = mod(21601 + hora.idx * 5400 + k * 450, 86400);
    applyManual(manualDay, secToTimeInput(totalSec));
  };

  const handleSliderChange = (offsetSec: number) => {
    if (isLive) return;
    const totalSec = mod(21601 + hora.idx * 5400 + offsetSec, 86400);
    applyManual(manualDay, secToTimeInput(totalSec));
  };

  // Build 12-row time table for current Yam (exact 7m30s slots)
  const tableRows = useMemo(() => {
    const yamBase = 21601 + hora.idx * 5400;
    return Array.from({ length: 12 }, (_, k) => {
      const cellIdx = (hora.first + k) % 12;
      const startSec = mod(yamBase + k * 450, 86400);
      const endSec = mod(startSec + 449, 86400);
      const digits = hora.chart.cells[cellIdx];
      const isAsc = cellIdx === hora.asc;
      return {
        slotNum: k + 1,
        k,
        cellIdx,
        range: `${formatSecColon(startSec)}–${formatSecColon(endSec)}`,
        digits,
        isAsc,
        isActive: k === hora.k,
      };
    });
  }, [hora]);

  const yamBaseSec = mod(21601 + hora.idx * 5400, 86400);
  const yamEndSec = mod(yamBaseSec + 5399, 86400);
  const yamBannerRange = formatYamRange(yamBaseSec, yamEndSec);

  const ringSubtitle =
    ringMode === "time"
      ? isEn
        ? "Displays end time of each 7m 30s slot"
        : "แสดงเวลาสิ้นสุดของแต่ละช่องตามดวงยาม"
      : ringMode === "zodiac"
        ? isEn
          ? "Aries at top • 12 signs counter-clockwise"
          : "เมษอยู่ด้านบน • เรียง 12 ราศีทวนเข็มนาฬิกา"
        : isEn
          ? `Ascendant ${hora.ascSignEn} = Tanu • Counter-clockwise to Winat`
          : `ลัคนาราศี${hora.ascSignTh} = ตนุ • นับทวนเข็มนาฬิกาถึงวินาศ`;

  const activePlanetsDecoded = useMemo(() => decodePlanets(hora.planets), [hora.planets]);

  const btnGoldActive =
    "bg-[#DFB870] text-[#1A1324] font-semibold border border-[#DFB870]";
  const btnGoldDisabled =
    "bg-[#8B7553]/75 text-[#1A1324]/85 font-semibold border border-[#8B7553]/60 cursor-not-allowed";
  const btnDark =
    "bg-[#2A2038] text-[#F0E8D8] border border-[#DFB870]/30 hover:border-[#DFB870]/70";
  const btnDarkDisabled =
    "bg-[#251C32] text-[#8E829C] border border-[#DFB870]/20 cursor-not-allowed";

  return (
    <div style={{ fontFamily: FONT_SARABUN }} className="mx-auto max-w-[1060px] text-[#F2EAD8]">
      {/* Main 2-Column Workspace (exact V2.6 FINAL proportions) */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN (~45%): Control Panel Card */}
        <div className="space-y-4 rounded-xl border border-[#DFB870]/35 bg-[#22192E] p-5 lg:col-span-5">
          {/* 1. LIVE / Manual Status Box */}
          <div className="rounded-lg border border-[#DFB870]/30 bg-[#2A2038] p-3.5">
            <div className="mb-2.5 flex items-center gap-2 text-xs text-[#D5CBB8]">
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  isLive ? "bg-[#7EC88B]" : "bg-[#A89DB5]"
                }`}
              />
              <span>
                {isLive
                  ? isEn
                    ? "Live Tracking · Thailand"
                    : "ติดตามเวลาจริง · ประเทศไทย"
                  : isEn
                    ? "Paused · Manual Selection"
                    : "หยุดติดตามเวลา · เลือกเอง"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={isLive}
                onClick={switchToLive}
                className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                  isLive ? btnGoldActive : btnDark
                }`}
              >
                ● {isEn ? "Live (LIVE)" : "เวลาจริง (LIVE)"}
              </button>
              <button
                type="button"
                aria-pressed={!isLive}
                onClick={switchToManual}
                className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                  !isLive ? btnGoldActive : btnDark
                }`}
              >
                {isEn ? "Manual" : "เลือกเอง (Manual)"}
              </button>
            </div>

            {isLive ? (
              <div className="mt-3 space-y-0.5">
                <p className="font-mono text-2xl font-bold tracking-wide text-[#DFB870] tabular-nums">
                  {hora.timeStr} {isEn ? "ICT" : "น."}
                </p>
                <p className="text-xs text-[#E5DCC9]">
                  {isEn
                    ? `${hora.dayNameEn} ${hora.dateStr ?? ""} · Asia/Bangkok`
                    : formatThaiBeDate(hora.dateStr, hora.dayNameTh)}
                </p>
                <p className="text-xs text-[#C4B8C9]">
                  {isEn ? "Next cell in " : "เปลี่ยนช่องใน "}
                  <strong className="font-mono text-[#DFB870] tabular-nums">
                    00:{formatCountdown(hora.secondsToNextCell)}
                  </strong>
                  {isEn ? " · Next yam in " : " · เปลี่ยนยามใน "}
                  <strong className="font-mono text-[#DFB870] tabular-nums">
                    00:{formatCountdown(hora.secondsToNextYam)}
                  </strong>
                </p>
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[#C4B8C9]">
                {isEn
                  ? "Select weekday, yam, or enter a time freely. Click LIVE to return to current Thailand time."
                  : "เลือกวัน ยาม หรือกรอกเวลาได้ตามต้องการ กด LIVE เพื่อกลับสู่เวลาปัจจุบัน"}
              </p>
            )}
          </div>

          {/* 2. Weekday Selector (4-col grid) */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#DFB870]">
              {isEn ? "Astrological Weekday" : "วันประจำดวงยาม"}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {WEEKDAYS_TH.map((dayTh, idx) => {
                const active = hora.day === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isLive}
                    onClick={() => applyManual(idx, manualTime)}
                    className={`rounded-lg px-2 py-2 text-xs transition-colors ${
                      active
                        ? isLive
                          ? btnGoldDisabled
                          : btnGoldActive
                        : isLive
                          ? btnDarkDisabled
                          : btnDark
                    }`}
                  >
                    {isEn ? WEEKDAYS_EN[idx].slice(0, 3) : dayTh}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Time Input + ตรวจยาม Button */}
          <div>
            <label htmlFor="horathainu-time-input" className="mb-1.5 block text-xs font-medium text-[#DFB870]">
              {isEn ? "Target Time (24-hour)" : "เวลาที่ต้องการพยากรณ์ (24 ชั่วโมง)"}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="horathainu-time-input"
                type="text"
                disabled={isLive}
                value={manualTime}
                onChange={(e) => setManualTime(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isLive) {
                    e.preventDefault();
                    applyManual(manualDay, manualTime);
                  }
                }}
                placeholder="HH:MM:SS"
                className="rounded-lg border border-[#DFB870]/30 bg-[#2A2038] px-3 py-2 font-mono text-sm text-[#F2EAD8] focus:border-[#DFB870] focus:outline-none disabled:cursor-not-allowed disabled:opacity-55"
              />
              <button
                type="button"
                disabled={isLive}
                onClick={() => applyManual(manualDay, manualTime)}
                className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                  isLive ? btnGoldDisabled : btnGoldActive
                }`}
              >
                {isEn ? "Check Yam" : "ตรวจยาม"}
              </button>
            </div>
            {manualError && (
              <p role="alert" className="mt-1.5 text-xs text-red-300">
                {manualError}
              </p>
            )}
          </div>

          {/* 4. Day / Night Toggle */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLive}
              onClick={() => selectYamIdx((hora.yam - 1) % 8)}
              className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                hora.isDaytime
                  ? isLive
                    ? btnGoldDisabled
                    : btnGoldActive
                  : isLive
                    ? btnDarkDisabled
                    : btnDark
              }`}
            >
              ☀ {isEn ? "Daytime" : "กลางวัน"}
            </button>
            <button
              type="button"
              disabled={isLive}
              onClick={() => selectYamIdx(8 + ((hora.yam - 1) % 8))}
              className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                !hora.isDaytime
                  ? isLive
                    ? btnGoldDisabled
                    : btnGoldActive
                  : isLive
                    ? btnDarkDisabled
                    : btnDark
              }`}
            >
              ☾ {isEn ? "Nighttime" : "กลางคืน"}
            </button>
          </div>

          {/* 5. Yama 1–8 Selector (4x2 grid) */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-[#DFB870]">
              {isEn ? "Select Yam" : "เลือกยาม"}
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: 8 }, (_, i) => {
                const yamNum = i + 1;
                const active = hora.yam === yamNum;
                const targetIdx = (hora.isDaytime ? 0 : 8) + i;
                return (
                  <button
                    key={yamNum}
                    type="button"
                    disabled={isLive}
                    onClick={() => selectYamIdx(targetIdx)}
                    className={`rounded-lg px-2 py-2 text-xs transition-colors ${
                      active
                        ? isLive
                          ? btnGoldDisabled
                          : btnGoldActive
                        : isLive
                          ? btnDarkDisabled
                          : btnDark
                    }`}
                  >
                    {isEn ? `Yam ${yamNum}` : `ยาม ${yamNum}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Active Yama Summary Banner */}
          <div className="rounded-lg border border-[#DFB870]/20 bg-[#2E233E] px-4 py-3.5 text-center">
            <p
              style={{ fontFamily: FONT_CHARM }}
              className="text-2xl font-bold text-[#F5EEDD] sm:text-[26px]"
            >
              {isEn
                ? `${hora.dayNameEn} · ${hora.periodEn} · Yam ${hora.yam}`
                : `วัน${hora.dayNameTh} · ${hora.period} · ยามที่ ${hora.yam}`}
            </p>
            <p className="mt-1 text-lg font-bold text-[#E2BC74] tabular-nums">
              {yamBannerRange}
            </p>
          </div>

          {/* 7. Prev / Next Yama */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isLive}
              onClick={() => stepYam(-1)}
              className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                isLive ? btnDarkDisabled : btnDark
              }`}
            >
              ‹ {isEn ? "Previous Yam" : "ยามก่อนหน้า"}
            </button>
            <button
              type="button"
              disabled={isLive}
              onClick={() => stepYam(1)}
              className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                isLive ? btnDarkDisabled : btnDark
              }`}
            >
              {isEn ? "Next Yam" : "ยามถัดไป"} ›
            </button>
          </div>

          {/* 8. Highlight Toggle Checkbox (always enabled) */}
          <label className="flex cursor-pointer items-center gap-2 text-xs text-[#E5DCC9]">
            <input
              type="checkbox"
              checked={highlightActive}
              onChange={(e) => setHighlightActive(e.target.checked)}
              className="h-4 w-4 accent-[#DFB870]"
            />
            {isEn ? "Highlight active time cell" : "ระบายสีช่องเวลาที่ตรวจ"}
          </label>

          {/* 9. Intra-Yama Time Scrubber (0..5399s) */}
          <div className="space-y-1.5 border-t border-[#DFB870]/20 pt-3">
            <label htmlFor="horathainu-scrubber" className="block text-xs font-medium text-[#DFB870]">
              {isEn ? "Scrub time within Yam" : "เลื่อนเวลาภายในยาม"}
            </label>
            <input
              id="horathainu-scrubber"
              type="range"
              min={0}
              max={5399}
              disabled={isLive}
              value={hora.offset}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="w-full accent-[#DFB870] disabled:cursor-not-allowed disabled:opacity-50"
            />
            <div className="space-y-0.5 text-center text-xs">
              <p className="font-mono text-base font-bold text-[#DFB870] tabular-nums">
                {hora.timeStr}
              </p>
              <p className="text-[#E5DCC9]">
                {isEn ? "Slot " : "ช่วง "}
                <span className="font-mono">
                  {hora.cellInterval.startColon} – {hora.cellInterval.endColon}
                </span>
              </p>
              <p className="text-[#F2EAD8]">
                {hora.activeCell === hora.asc && (
                  <span className="mr-2 inline-flex items-center gap-1 align-middle text-[#E57373]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="inline h-3.5 w-3.5 object-contain" />
                    {isEn ? "Ascendant" : "ลัคนา"}
                  </span>
                )}
                {activePlanetsDecoded.length > 0
                  ? activePlanetsDecoded
                      .map((p) => `${p.thaiNumeral} ${isEn ? p.name_en : p.name_th}`)
                      .join(" · ")
                  : hora.activeCell === hora.asc
                    ? ""
                    : isEn
                      ? "No planets in slot"
                      : "ไม่มีพระเคราะห์"}
              </p>
            </div>
          </div>

          {/* 10. Expandable 12-row Time Table */}
          <details className="border-t border-[#DFB870]/20 pt-3">
            <summary className="cursor-pointer text-xs font-semibold text-[#DFB870] select-none hover:text-[#F0D395]">
              {isEn ? "Show 12-slot forecast time table" : "แสดงตารางเวลาประกอบการพยากรณ์"}
            </summary>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DFB870]/30 text-[#DFB870]">
                    <th className="py-1.5 pr-2 font-semibold">{isEn ? "Slot" : "ช่อง"}</th>
                    <th className="py-1.5 pr-2 font-semibold">{isEn ? "Interval" : "ช่วงเวลา"}</th>
                    <th className="py-1.5 font-semibold">{isEn ? "Planets / Asc" : "พระเคราะห์ / ลัคนา"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFB870]/15">
                  {tableRows.map((row) => (
                    <tr
                      key={row.slotNum}
                      onClick={() => selectCellInManual(row.cellIdx)}
                      className={`${
                        row.isActive ? "bg-[#DFB870]/25 font-semibold" : ""
                      } ${!isLive ? "cursor-pointer hover:bg-[#DFB870]/10" : ""}`}
                    >
                      <td className="py-1.5 pr-2 tabular-nums">{row.slotNum}</td>
                      <td className="py-1.5 pr-2 font-mono text-[11px] tabular-nums">{row.range}</td>
                      <td className="py-1.5">
                        {!row.isAsc && !row.digits ? (
                          <span className="text-[#9B91A8]">—</span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5">
                            {row.isAsc && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="inline h-3.5 w-3.5 object-contain" />
                            )}
                            {row.digits && (
                              <span style={{ fontFamily: FONT_CHARM }} className="text-sm font-bold tracking-wider">
                                {toThaiDigits(row.digits).split("").join(" ")}
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>

          {/* 11. Methodology Footnote */}
          <p className="border-t border-[#DFB870]/20 pt-3 text-[11px] leading-relaxed text-[#B8ADBE]">
            {isEn
              ? "LIVE references Asia/Bangkok (UTC+7) · 00:00:00–06:00:00 uses previous astrological weekday · New astrological day begins at 06:00:01 · Manual mode uses the selected weekday directly."
              : "LIVE อ้างอิง Asia/Bangkok (UTC+7) · เวลา 00:00:00–06:00:00 ใช้วันประจำยามก่อนหน้า · เริ่มวันประจำยามใหม่เวลา 06:00:01 ตามสมมติฐานเดิมที่ให้วินาทีสิ้นสุดอยู่ช่องเดิม · โหมดเลือกเองใช้วันประจำยามที่เลือกโดยตรง"}
          </p>
        </div>

        {/* RIGHT COLUMN (~55%): Horathainu Wheel Card */}
        <div className="rounded-xl border border-[#DFB870]/35 bg-[#22192E] p-5 lg:col-span-7">
          {/* Outer Ring Mode Switcher */}
          <div className="mb-4 text-center">
            <p className="mb-2 text-xs font-semibold text-[#DFB870]">
              {isEn ? "Outer Ring Display" : "แสดงข้อมูลวงนอก"}
            </p>
            <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
              {(
                [
                  ["time", "เวลา", "Time"],
                  ["zodiac", "ราศี", "Zodiac"],
                  ["house", "เรือนภพ", "Houses"],
                ] as const
              ).map(([m, th, en]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={ringMode === m}
                  onClick={() => setRingMode(m)}
                  className={`rounded-lg px-3 py-2 text-xs transition-colors ${
                    ringMode === m ? btnGoldActive : btnDark
                  }`}
                >
                  {isEn ? en : th}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#D5CBB8]">{ringSubtitle}</p>
          </div>

          {/* 1:1 Traditional Parchment Wheel */}
          <HorathainuWheel
            hora={hora}
            ringMode={ringMode}
            highlightActive={highlightActive}
            interactive={!isLive}
            onSelectCell={selectCellInManual}
            locale={locale}
          />

          {/* Legend & Captions */}
          <div className="mt-4 space-y-1.5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#E5DCC9]">
              <span className="inline-flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="h-3.5 w-3.5 object-contain" />
                {isEn ? "Ascendant" : "ลัคนา"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span style={{ fontFamily: FONT_CHARM }} className="text-sm font-bold text-[#F2EAD8]">
                  ๐ ๑ ๒ ๓
                </span>
                • {isEn ? "Planets" : "พระเคราะห์"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-[2px] bg-[#E6B450]" />
                {isEn ? "Active time cell" : "ช่องเวลาที่ตรวจ"}
              </span>
            </div>
            <p className="text-xs text-[#D5CBB8]">
              {isEn
                ? "Manual mode: click any wheel cell or table row to select a time slot"
                : "โหมดเลือกเอง: คลิกช่องในจักรหรือแถวในตารางเพื่อเลือกช่วงเวลา"}
            </p>
            <p className="text-[11px] text-[#A89DB5]">
              พระเคราะห์: Charm Bold (เวกเตอร์จากภาพอ้างอิง) · หัวข้อและช่องกลาง: Charm Bold · เมนูและจักร: Sarabun
            </p>
          </div>
        </div>
      </div>

      {/* Bottom V2.6 FINAL Footer */}
      <div className="mt-8 border-t border-[#DFB870]/35 pt-4 text-center">
        <p className="text-[11px] tracking-[0.14em] text-[#C9A769] uppercase">
          ARMKANGHORA • YAMA ASTROLOGY V2.6 FINAL · CHARM + SARABUN · LIVE MODE • RING 3 MODES • ข้อมูลจากเอกสารต้นฉบับ 112 หน้า
        </p>
      </div>
    </div>
  );
}
