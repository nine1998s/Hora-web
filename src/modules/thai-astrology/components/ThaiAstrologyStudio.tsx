"use client";

import { useState, useMemo } from "react";
import {
  AlertTriangle,
  Calendar,
  Compass,
  Download,
  Globe2,
  Loader2,
  MapPin,
  Sparkles,
  Table2,
} from "lucide-react";
import {
  DEFAULT_CONFIG,
  LOCATION_PRESETS,
  PLANETS_META,
  ZODIAC_SIGNS_META,
} from "../constants";
import type {
  AscendantMethodCode,
  AyanamsaCode,
  CalendarEra,
  CalculationMethodCode,
  HouseSystemCode,
  KetuModeCode,
  NodeModeCode,
  PlanetSetCode,
  ThaiAstrologyResult,
  TimeAccuracy,
} from "../types";
import { ThaiHoroscopeWheel, type WheelMode } from "./ThaiHoroscopeWheel";

type VisualTab = WheelMode | "table";
type TechniqueTab = "taksa" | "triwai" | "vimshottari" | "aspects" | "meta";

function formatShortDate(iso: string, isEn: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(isEn ? "en-GB" : "th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function ThaiAstrologyStudio({ locale = "th" }: { locale?: "th" | "en" }) {
  const isEn = locale === "en";

  // Birth state
  const [fullName, setFullName] = useState("");
  const [era, setEra] = useState<CalendarEra>("BE");
  const [year, setYear] = useState(2538);
  const [month, setMonth] = useState(5);
  const [day, setDay] = useState(15);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(30);
  const [second, setSecond] = useState(0);
  const [timeAccuracy, setTimeAccuracy] = useState<TimeAccuracy>("exact");
  const [locQuery, setLocQuery] = useState("");
  const [birthplace, setBirthplace] = useState(LOCATION_PRESETS[0].label_th);
  const [country, setCountry] = useState("Thailand");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [district, setDistrict] = useState("พระนคร");
  const [latitude, setLatitude] = useState(13.7563);
  const [longitude, setLongitude] = useState(100.5018);
  const [timezone, setTimezone] = useState("Asia/Bangkok");

  // Transit state
  const [enableTransit, setEnableTransit] = useState(false);
  const [showTransitRing, setShowTransitRing] = useState(true);
  const [tYear, setTYear] = useState(2569);
  const [tMonth, setTMonth] = useState(12);
  const [tDay, setTDay] = useState(18);
  const [tHour, setTHour] = useState(12);
  const [tMinute, setTMinute] = useState(0);
  const [tLabel, setTLabel] = useState("กรุงเทพมหานคร");
  const [tLat, setTLat] = useState(13.7563);
  const [tLon, setTLon] = useState(100.5018);
  const [tTz, setTTz] = useState("Asia/Bangkok");

  // Config state
  const [method, setMethod] = useState<CalculationMethodCode>(DEFAULT_CONFIG.method);
  const [ayanamsa, setAyanamsa] = useState<AyanamsaCode>(DEFAULT_CONFIG.ayanamsa);
  const [ascMethod, setAscMethod] = useState<AscendantMethodCode>(DEFAULT_CONFIG.ascendant_method);
  const [houseSystem, setHouseSystem] = useState<HouseSystemCode>(DEFAULT_CONFIG.house_system);
  const [planetSet, setPlanetSet] = useState<PlanetSetCode>(DEFAULT_CONFIG.planet_set);
  const [ketuMode, setKetuMode] = useState<KetuModeCode>(DEFAULT_CONFIG.ketu_mode);
  const [nodeMode, setNodeMode] = useState<NodeModeCode>(DEFAULT_CONFIG.node_mode);
  const [wedNightRahu, setWedNightRahu] = useState(true);

  // Output & UI state
  const [result, setResult] = useState<ThaiAstrologyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visualTab, setVisualTab] = useState<VisualTab>("rasi");
  const [techTab, setTechTab] = useState<TechniqueTab>("taksa");

  const filteredLocations = useMemo(() => {
    const q = locQuery.trim().toLowerCase();
    if (!q) return LOCATION_PRESETS;
    return LOCATION_PRESETS.filter(
      (l) =>
        l.label_th.toLowerCase().includes(q) ||
        l.label_en.toLowerCase().includes(q) ||
        l.province.toLowerCase().includes(q) ||
        l.country.toLowerCase().includes(q)
    );
  }, [locQuery]);

  const handleEraSwitch = (nextEra: CalendarEra) => {
    if (nextEra === era) return;
    setYear((y) => (nextEra === "BE" ? y + 543 : y - 543));
    setTYear((y) => (nextEra === "BE" ? y + 543 : y - 543));
    setEra(nextEra);
  };

  const applyLocationPreset = (id: string) => {
    const found = LOCATION_PRESETS.find((l) => l.id === id);
    if (!found) return;
    setBirthplace(isEn ? found.label_en : found.label_th);
    setCountry(found.country);
    setProvince(found.province);
    setDistrict(found.district ?? "");
    setLatitude(found.latitude);
    setLongitude(found.longitude);
    setTimezone(found.iana_timezone);
  };

  const setTransitNow = () => {
    const now = new Date();
    setTYear(era === "BE" ? now.getFullYear() + 543 : now.getFullYear());
    setTMonth(now.getMonth() + 1);
    setTDay(now.getDate());
    setTHour(now.getHours());
    setTMinute(now.getMinutes());
    setEnableTransit(true);
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        birth: {
          full_name: fullName.trim() || undefined,
          calendar_era: era,
          year: Number(year),
          month: Number(month),
          day: Number(day),
          hour: timeAccuracy === "unknown" ? undefined : Number(hour),
          minute: timeAccuracy === "unknown" ? undefined : Number(minute),
          second: timeAccuracy === "unknown" ? undefined : Number(second),
          time_accuracy: timeAccuracy,
          country,
          province,
          district,
          birthplace,
          latitude: Number(latitude),
          longitude: Number(longitude),
          iana_timezone: timezone,
        },
        transit: enableTransit
          ? {
              calendar_era: era,
              year: Number(tYear),
              month: Number(tMonth),
              day: Number(tDay),
              hour: Number(tHour),
              minute: Number(tMinute),
              second: 0,
              location_label: tLabel,
              latitude: Number(tLat),
              longitude: Number(tLon),
              iana_timezone: tTz,
            }
          : null,
        config: {
          method,
          ayanamsa,
          ascendant_method: ascMethod,
          house_system: houseSystem,
          planet_set: planetSet,
          ketu_mode: ketuMode,
          node_mode: nodeMode,
          wednesday_night_rahu: wedNightRahu,
        },
      };

      const res = await fetch("/api/thai-astrology/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; result?: ThaiAstrologyResult; error?: string };
      if (!res.ok || !data.ok || !data.result) {
        throw new Error(data.error || (isEn ? "Calculation failed" : "คำนวณดวงชะตาไม่สำเร็จ"));
      }
      setResult(data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  const handleExportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `armkanghora-chart-${result.input_hash}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputCls =
    "w-full rounded-xl border border-gold/25 bg-navy/80 px-3 py-2 text-sm text-cream placeholder:text-muted/50 focus:border-gold focus:outline-none";
  const labelCls = "mb-1 block text-xs font-medium text-gold/85";

  return (
    <div className="space-y-8">
      {/* Main Form */}
      <form
        onSubmit={handleCalculate}
        className="rounded-3xl border border-gold/25 bg-deep-blue/70 p-5 shadow-2xl backdrop-blur-md sm:p-8"
      >
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Column 1: Birth Data */}
          <div className="space-y-4 lg:col-span-6">
            <div className="flex items-center justify-between gap-3 border-b border-gold/15 pb-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-cream">
                <Calendar className="h-4 w-4 text-gold" />
                {isEn ? "1. Birth Information (Natal)" : "1. ข้อมูลกำเนิด (ดวงเดิม)"}
              </h2>
              <div className="inline-flex rounded-full border border-gold/30 bg-navy p-0.5 text-xs">
                {(["BE", "CE"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleEraSwitch(opt)}
                    className={`rounded-full px-3 py-1 font-medium transition-colors ${
                      era === opt ? "bg-gold text-navy" : "text-muted hover:text-cream"
                    }`}
                  >
                    {opt === "BE" ? "พ.ศ." : "ค.ศ."}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>{isEn ? "Full name (optional)" : "ชื่อ-นามสกุล (ไม่บังคับ)"}</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={isEn ? "Optional label for this chart" : "ระบุชื่อสำหรับแสดงบนผังดวง"}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>{isEn ? "Day" : "วัน"}</label>
                <input type="number" min={1} max={31} value={day} onChange={(e) => setDay(Number(e.target.value))} className={inputCls} required />
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Month" : "เดือน"}</label>
                <input type="number" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))} className={inputCls} required />
              </div>
              <div>
                <label className={labelCls}>{era === "BE" ? "ปี (พ.ศ.)" : "Year (CE)"}</label>
                <input type="number" min={1800} max={2800} value={year} onChange={(e) => setYear(Number(e.target.value))} className={inputCls} required />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="col-span-2 sm:col-span-1">
                <label className={labelCls}>{isEn ? "Time accuracy" : "ความแม่นยำเวลา"}</label>
                <select
                  value={timeAccuracy}
                  onChange={(e) => setTimeAccuracy(e.target.value as TimeAccuracy)}
                  className={inputCls}
                >
                  <option value="exact">{isEn ? "Exact" : "ทราบเวลาแน่ชัด"}</option>
                  <option value="approximate">{isEn ? "Approx." : "โดยประมาณ"}</option>
                  <option value="unknown">{isEn ? "Unknown" : "ไม่ทราบเวลา"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Hour" : "ชั่วโมง"}</label>
                <input
                  type="number"
                  min={0}
                  max={23}
                  disabled={timeAccuracy === "unknown"}
                  value={hour}
                  onChange={(e) => setHour(Number(e.target.value))}
                  className={`${inputCls} disabled:opacity-40`}
                />
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Min" : "นาที"}</label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  disabled={timeAccuracy === "unknown"}
                  value={minute}
                  onChange={(e) => setMinute(Number(e.target.value))}
                  className={`${inputCls} disabled:opacity-40`}
                />
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Sec" : "วินาที"}</label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  disabled={timeAccuracy === "unknown"}
                  value={second}
                  onChange={(e) => setSecond(Number(e.target.value))}
                  className={`${inputCls} disabled:opacity-40`}
                />
              </div>
            </div>

            {/* Location Picker */}
            <div className="space-y-3 rounded-2xl border border-gold/15 bg-navy/45 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-gold">
                <MapPin className="h-3.5 w-3.5" />
                {isEn ? "Birth Location & Coordinates" : "สถานที่เกิด & พิกัดภูมิศาสตร์"}
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={locQuery}
                  onChange={(e) => setLocQuery(e.target.value)}
                  placeholder={isEn ? "Search city/province..." : "ค้นหาจังหวัด/เมือง..."}
                  className={inputCls}
                />
                <select
                  onChange={(e) => applyLocationPreset(e.target.value)}
                  defaultValue="bkk"
                  className={inputCls}
                >
                  {filteredLocations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {isEn ? l.label_en : l.label_th}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className={labelCls}>{isEn ? "Latitude" : "ละติจูด"}</label>
                  <input type="number" step="0.0001" value={latitude} onChange={(e) => setLatitude(Number(e.target.value))} className={inputCls} required />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? "Longitude" : "ลองจิจูด"}</label>
                  <input type="number" step="0.0001" value={longitude} onChange={(e) => setLongitude(Number(e.target.value))} className={inputCls} required />
                </div>
                <div>
                  <label className={labelCls}>{isEn ? "IANA Timezone" : "เขตเวลา (IANA)"}</label>
                  <input type="text" value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputCls} required />
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Calculation Profile + Optional Transit */}
          <div className="space-y-4 lg:col-span-6">
            <h2 className="flex items-center gap-2 border-b border-gold/15 pb-3 text-base font-semibold text-cream">
              <Compass className="h-4 w-4 text-gold" />
              {isEn ? "2. Calculation Method Profile" : "2. ปฏิทินและวิธีคำนวณ"}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>{isEn ? "Calendar Method" : "ระบบปฏิทิน"}</label>
                <select value={method} onChange={(e) => setMethod(e.target.value as CalculationMethodCode)} className={inputCls}>
                  <option value="nirayana">{isEn ? "Nirayana (Sidereal Ephemeris)" : "นิรายนะวิธี (ดาราศาสตร์)"}</option>
                  <option value="suriyayatra">{isEn ? "Classical Suriyayatra" : "สุริยยาตร์ (คัมภีร์ดั้งเดิม)"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Ayanamsa" : "อายนางศะ"}</label>
                <select
                  value={ayanamsa}
                  disabled={method === "suriyayatra"}
                  onChange={(e) => setAyanamsa(e.target.value as AyanamsaCode)}
                  className={`${inputCls} disabled:opacity-45`}
                >
                  <option value="lahiri">{isEn ? "Lahiri / Chitrapaksha" : "ลาหิรี / จิตรปักษ์"}</option>
                  <option value="fagan_bradley">Fagan-Bradley</option>
                  <option value="raman">B.V. Raman</option>
                  <option value="krishnamurti">Krishnamurti (KP)</option>
                  <option value="tropical">{isEn ? "Tropical (0°)" : "สายนะ (ไม่ตัดอายนางศะ)"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Ascendant Method" : "วิธีคำนวณลัคนา"}</label>
                <select value={ascMethod} onChange={(e) => setAscMethod(e.target.value as AscendantMethodCode)} className={inputCls}>
                  <option value="astronomical_sidereal">{isEn ? "Astronomical Sidereal" : "ดาราศาสตร์ (นิรายนะ)"}</option>
                  <option value="thai_antonati_standard">{isEn ? "Thai Anto-nati (Sunrise)" : "อันโตนาทีสามัญ (อาทิตย์อุทัย)"}</option>
                  <option value="astronomical_tropical">{isEn ? "Astronomical Tropical" : "ดาราศาสตร์ (สายนะ)"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "House System" : "ระบบเรือนชะตา"}</label>
                <select value={houseSystem} onChange={(e) => setHouseSystem(e.target.value as HouseSystemCode)} className={inputCls}>
                  <option value="whole_sign">{isEn ? "Whole Sign (Thai Rasi)" : "ราศีเต็มเรือน (Whole Sign)"}</option>
                  <option value="equal">{isEn ? "Equal House" : "สมภาค (Equal 30°)"}</option>
                  <option value="sripati_bhava">{isEn ? "Sripati Bhava" : "ภวจักรศรีปติ (Sripati)"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Planet Set" : "ชุดดาวพระเคราะห์"}</label>
                <select value={planetSet} onChange={(e) => setPlanetSet(e.target.value as PlanetSetCode)} className={inputCls}>
                  <option value="thai_traditional_10">{isEn ? "Thai 10 (Sun–Uranus)" : "ไทย 10 ดวง (๑–๐)"}</option>
                  <option value="vedic_9">{isEn ? "Navagraha 9 (Sun–Ketu)" : "นพเคราะห์ 9 ดวง (๑–๙)"}</option>
                  <option value="extended_12">{isEn ? "Extended 12 (+Neptune/Pluto)" : "ครบ 12 ดวง (+เนปจูน/พลูโต)"}</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>{isEn ? "Ketu & Node" : "เกตุ / ราหู"}</label>
                <div className="grid grid-cols-2 gap-2">
                  <select value={ketuMode} onChange={(e) => setKetuMode(e.target.value as KetuModeCode)} className={inputCls}>
                    <option value="south_node">{isEn ? "South Node" : "เกตุสากล"}</option>
                    <option value="thai_ketu">{isEn ? "Thai Ketu" : "เกตุไทย"}</option>
                  </select>
                  <select value={nodeMode} onChange={(e) => setNodeMode(e.target.value as NodeModeCode)} className={inputCls}>
                    <option value="mean">Mean</option>
                    <option value="true">True</option>
                  </select>
                </div>
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={wedNightRahu}
                onChange={(e) => setWedNightRahu(e.target.checked)}
                className="accent-gold"
              />
              {isEn ? "Separate Wednesday Night (Rahu) for Taksa" : "แยกวันพุธกลางคืน (ราหู ๘) สำหรับทักษา"}
            </label>

            {method === "suriyayatra" && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-950/35 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-200/90">
                {isEn
                  ? "Suriyayatra mode currently emits Sun, Moon, Rahu, and Thai Ketu (Surya Siddhanta Mahayuga mean + manda, UNVERIFIED vs MyHora). Mars, Mercury, Jupiter, Venus, and Saturn Sīghra tables are NOT IMPLEMENTED to avoid inaccurate geocentric positions."
                  : "โหมดสุริยยาตร์แสดงเฉพาะ อาทิตย์ จันทร์ ราหู และเกตุไทย (mean + manda จากคัมภีร์สุริยยาตร์, UNVERIFIED เทียบ MyHora) — ดาวอังคาร พุธ พฤหัสบดี ศุกร์ เสาร์ (ตารางศีฆรผล) ยังอยู่ในสถานะ NOT IMPLEMENTED เพื่อไม่ให้แสดงตำแหน่งคลาดเคลื่อน"}
              </div>
            )}

            {/* Optional Transit Chart */}
            <div className="rounded-2xl border border-gold/15 bg-navy/45 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-gold">
                  <input
                    type="checkbox"
                    checked={enableTransit}
                    onChange={(e) => setEnableTransit(e.target.checked)}
                    className="accent-gold"
                  />
                  <Globe2 className="h-3.5 w-3.5" />
                  {isEn ? "3. Compare Transit Chart (Optional)" : "3. เปรียบเทียบดวงจร (ไม่บังคับ)"}
                </label>
                <button
                  type="button"
                  onClick={setTransitNow}
                  className="rounded-full border border-gold/30 px-2.5 py-0.5 text-[11px] text-gold hover:bg-gold/10"
                >
                  {isEn ? "Use Now" : "ใช้เวลาปัจจุบัน"}
                </button>
              </div>
              {enableTransit && (
                <div className="mt-3 space-y-2.5">
                  <div className="grid grid-cols-5 gap-2">
                    <input type="number" min={1} max={31} value={tDay} onChange={(e) => setTDay(Number(e.target.value))} placeholder="D" className={inputCls} />
                    <input type="number" min={1} max={12} value={tMonth} onChange={(e) => setTMonth(Number(e.target.value))} placeholder="M" className={inputCls} />
                    <input type="number" value={tYear} onChange={(e) => setTYear(Number(e.target.value))} placeholder="Y" className={inputCls} />
                    <input type="number" min={0} max={23} value={tHour} onChange={(e) => setTHour(Number(e.target.value))} placeholder="H" className={inputCls} />
                    <input type="number" min={0} max={59} value={tMinute} onChange={(e) => setTMinute(Number(e.target.value))} placeholder="Min" className={inputCls} />
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input type="text" value={tLabel} onChange={(e) => setTLabel(e.target.value)} placeholder="Location" className={inputCls} />
                    <input type="number" step="0.0001" value={tLat} onChange={(e) => setTLat(Number(e.target.value))} placeholder="Lat" className={inputCls} />
                    <input type="number" step="0.0001" value={tLon} onChange={(e) => setTLon(Number(e.target.value))} placeholder="Lon" className={inputCls} />
                    <input type="text" value={tTz} onChange={(e) => setTTz(e.target.value)} placeholder="TZ" className={inputCls} />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-gold/15 pt-5">
          <p className="text-[11px] text-muted">
            {isEn
              ? "Engine: astronomy-engine (MIT) · Historical IANA timezone · Original input preserved"
              : "เอนจิน: astronomy-engine (MIT) · รองรับเขตเวลาย้อนหลัง & DST · คงเวลาเกิดต้นฉบับ"}
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-8 py-3 text-sm font-semibold text-navy shadow-lg shadow-gold/20 transition-all hover:bg-gold-light disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading
              ? isEn
                ? "Calculating..."
                : "กำลังผูกดวง..."
              : isEn
                ? "Calculate Chart"
                : "ผูกดวงชะตา"}
          </button>
        </div>
      </form>

      {/* Results Section */}
      {result && (
        <div className="space-y-8">
          {/* Disclaimer Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold/30 bg-navy-deep/80 px-5 py-3 text-xs text-muted">
            <span>
              <strong className="text-gold">{result.validation_status}:</strong>{" "}
              {isEn ? result.disclaimer_en : result.disclaimer_th}
            </span>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 px-3 py-1 text-gold hover:bg-gold/10"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>

          {/* Chart + Planetary Summary Grid */}
          <div className="rounded-3xl border border-gold/25 bg-deep-blue/65 p-5 sm:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xl font-semibold text-cream">
                  {fullName.trim() || (isEn ? "Natal Horoscope Chart" : "ผังดวงชะตากำเนิด")}
                </h3>
                <p className="mt-0.5 text-xs text-muted">
                  {result.natal.resolved_time.original_date_str} ({result.natal.resolved_time.calendar_era}){" "}
                  · {result.natal.resolved_time.original_time_str}{" "}
                  · {result.natal.resolved_time.iana_timezone} ({result.natal.resolved_time.utc_offset_label}
                  {result.natal.resolved_time.is_dst ? " DST" : ""}) · {result.natal.location_label}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["rasi", "ราศีจักร", "Rasi"],
                    ["bhava", "ภวจักร", "Bhava"],
                    ["navamsa", "นวางค์ D9", "D9"],
                    ["drekkana", "ตรียางค์ D3", "D3"],
                    ["dasamsa", "ทศมังศ์ D10", "D10"],
                    ["table", "ตารางดาว", "Table"],
                  ] as const
                ).map(([id, th, en]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setVisualTab(id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      visualTab === id
                        ? "bg-gold text-navy"
                        : "border border-gold/25 text-muted hover:border-gold hover:text-cream"
                    }`}
                  >
                    {id === "table" && <Table2 className="h-3 w-3" />}
                    {isEn ? en : th}
                  </button>
                ))}
                {result.transit && (
                  <button
                    type="button"
                    onClick={() => setShowTransitRing((v) => !v)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                      showTransitRing
                        ? "border border-[#7CC4FA] bg-[#7CC4FA]/15 text-[#7CC4FA]"
                        : "border border-gold/20 text-muted"
                    }`}
                  >
                    {isEn ? "Transit Ring" : "วงดาวจร"}
                  </button>
                )}
              </div>
            </div>

            {visualTab === "table" ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-gold/25 text-gold">
                      <th className="py-2.5 pr-3">{isEn ? "Planet" : "ดาว"}</th>
                      <th className="py-2.5 pr-3">{isEn ? "Sign" : "ราศี"}</th>
                      <th className="py-2.5 pr-3">{isEn ? "Deg°Min'Sec\"" : "องศา-ลิปดา"}</th>
                      <th className="py-2.5 pr-3">{isEn ? "Nakshatra / Roek" : "นักษัตร / ฤกษ์"}</th>
                      <th className="py-2.5 pr-3">{isEn ? "Pada" : "บาท"}</th>
                      <th className="py-2.5 pr-3">{isEn ? "House" : "ภพ"}</th>
                      <th className="py-2.5 pr-3">D9</th>
                      <th className="py-2.5 pr-3">D3</th>
                      <th className="py-2.5">{isEn ? "Motion" : "การโคจร"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gold/10 text-cream">
                    {result.natal.ascendant && (
                      <tr className="bg-gold/5 font-medium">
                        <td className="py-2.5 pr-3 text-gold">
                          <span className="inline-flex items-center gap-2">
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gold/60 bg-ivory p-0.5">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="h-3.5 w-3.5 object-contain" />
                            </span>
                            {isEn ? "Ascendant" : "ลัคนา"}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">{isEn ? ZODIAC_SIGNS_META[result.natal.ascendant.sign_index].en : ZODIAC_SIGNS_META[result.natal.ascendant.sign_index].th}</td>
                        <td className="py-2.5 pr-3 font-mono">{result.natal.ascendant.dms.formatted}</td>
                        <td className="py-2.5 pr-3">{result.natal.ascendant.nakshatra_th} ({result.natal.ascendant.roek_th})</td>
                        <td className="py-2.5 pr-3">{result.natal.ascendant.pada}</td>
                        <td className="py-2.5 pr-3">1</td>
                        <td className="py-2.5 pr-3">{ZODIAC_SIGNS_META[result.natal.ascendant.navamsa_sign].th}</td>
                        <td className="py-2.5 pr-3">{ZODIAC_SIGNS_META[result.natal.ascendant.drekkana_sign].th}</td>
                        <td className="py-2.5 text-muted">—</td>
                      </tr>
                    )}
                    {result.natal.planets.map((p) => (
                      <tr key={p.code} className="hover:bg-navy/40">
                        <td className="py-2.5 pr-3 font-medium">
                          <span
                            className="mr-2 inline-block w-4 text-center text-base leading-none font-bold"
                            style={{ color: PLANETS_META[p.code].color, fontFamily: "var(--font-charm), serif" }}
                          >
                            {p.thai_numeral}
                          </span>
                          {isEn ? p.name_en : p.name_th}
                        </td>
                        <td className="py-2.5 pr-3">
                          {isEn ? ZODIAC_SIGNS_META[p.sign_index].en : ZODIAC_SIGNS_META[p.sign_index].th}
                        </td>
                        <td className="py-2.5 pr-3 font-mono">{p.dms.formatted}</td>
                        <td className="py-2.5 pr-3 text-muted">
                          {isEn ? p.nakshatra_en : `${p.nakshatra_th} (${p.roek_th})`}
                        </td>
                        <td className="py-2.5 pr-3">{p.pada}</td>
                        <td className="py-2.5 pr-3">{p.house_number}</td>
                        <td className="py-2.5 pr-3">{ZODIAC_SIGNS_META[p.navamsa_sign].th}</td>
                        <td className="py-2.5 pr-3">{ZODIAC_SIGNS_META[p.drekkana_sign].th}</td>
                        <td className="py-2.5">
                          {p.is_retrograde ? (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                              {isEn ? "Retrograde" : "พักร์ (พ)"}
                            </span>
                          ) : (
                            <span className="text-[10px] text-muted">{isEn ? "Direct" : "เดินหน้า"}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <ThaiHoroscopeWheel
                natal={result.natal}
                transit={result.transit}
                aspects={result.techniques.aspects}
                mode={visualTab}
                locale={locale}
                showTransit={showTransitRing}
              />
            )}
          </div>

          {/* Thai Astrology Techniques Tabs */}
          <div className="rounded-3xl border border-gold/25 bg-deep-blue/65 p-5 sm:p-8">
            <div className="mb-5 flex flex-wrap gap-2 border-b border-gold/15 pb-4">
              {(
                [
                  ["taksa", "ทักษา / มหาทักษา", "Taksa / Maha-Taksa"],
                  ["triwai", "ตรีวัย & ตนุเศษ", "Tri-Wai & Tanu-ses"],
                  ["vimshottari", "วิมโสตรีทศา", "Vimshottari Dasha"],
                  ["aspects", "มุมสัมพันธ์ดาว", "Aspects"],
                  ["meta", "ข้อมูลอ้างอิง & เอนจิน", "Engine Metadata"],
                ] as const
              ).map(([id, th, en]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTechTab(id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    techTab === id
                      ? "bg-gold text-navy"
                      : "border border-gold/25 text-muted hover:text-cream"
                  }`}
                >
                  {isEn ? en : th}
                </button>
              ))}
            </div>

            {techTab === "taksa" && (
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h4 className="mb-3 text-sm font-semibold text-gold">
                    {isEn ? "Natal Taksa" : "ทักษาเดิม"} —{" "}
                    {isEn ? result.techniques.taksa.day_label_en : result.techniques.taksa.day_label_th}
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {result.techniques.taksa.slots.map((s) => (
                      <div key={s.role_th} className="flex items-center justify-between rounded-xl border border-gold/15 bg-navy/60 px-3 py-2 text-xs">
                        <span className={s.role_th === "กาลกิณี" ? "text-red-300" : "text-muted"}>
                          {isEn ? s.role_en : s.role_th}
                        </span>
                        <span className="font-semibold text-cream">
                          {s.thai_numeral} {s.planet_name_th}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {result.techniques.taksa.maha_taksa_slots && (
                  <div>
                    <h4 className="mb-3 text-sm font-semibold text-gold">
                      {isEn
                        ? `Maha-Taksa (Running Age ${result.techniques.taksa.maha_taksa_age})`
                        : `มหาทักษาจร (อายุย่าง ${result.techniques.taksa.maha_taksa_age} ปี)`}
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {result.techniques.taksa.maha_taksa_slots.map((s) => (
                        <div key={s.role_th} className="flex items-center justify-between rounded-xl border border-gold/15 bg-navy/60 px-3 py-2 text-xs">
                          <span className={s.role_th === "กาลกิณี" ? "text-red-300" : "text-muted"}>
                            {isEn ? s.role_en : s.role_th}
                          </span>
                          <span className="font-semibold text-cream">
                            {s.thai_numeral} {s.planet_name_th}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {techTab === "triwai" && (
              <div className="space-y-6">
                <div className="grid gap-3 sm:grid-cols-3">
                  {result.techniques.tri_wai.map((tw) => (
                    <div
                      key={tw.stage}
                      className={`rounded-2xl border p-4 ${
                        tw.is_current ? "border-gold bg-gold/10" : "border-gold/15 bg-navy/50"
                      }`}
                    >
                      <p className="text-xs text-gold">{isEn ? tw.label_en : tw.label_th} · {tw.age_range}</p>
                      <p className="mt-1 text-lg font-semibold text-cream">
                        {tw.thai_numeral} {tw.planet_name_th}
                      </p>
                      <p className="text-xs text-muted">
                        {isEn ? ZODIAC_SIGNS_META[tw.sign_index].en : `เจ้าเรือนราศี${ZODIAC_SIGNS_META[tw.sign_index].th}`}
                      </p>
                    </div>
                  ))}
                </div>
                {result.techniques.tanu_ses && (
                  <div className="rounded-2xl border border-gold/20 bg-navy/60 p-4 text-xs">
                    <p className="font-semibold text-gold">
                      {isEn ? "Tanu-ses" : "ตนุเศษ"}: {result.techniques.tanu_ses.thai_numeral}{" "}
                      {result.techniques.tanu_ses.planet_name_th}
                    </p>
                    <p className="mt-1 text-muted">{result.techniques.tanu_ses.formula_note}</p>
                  </div>
                )}
              </div>
            )}

            {techTab === "vimshottari" && (
              <div className="space-y-5">
                <p className="text-xs text-muted">
                  {isEn ? "Moon Nakshatra" : "จันทร์เสวยนักษัตร"}:{" "}
                  <strong className="text-cream">{result.techniques.vimshottari.moon_nakshatra_th}</strong> ·{" "}
                  {isEn ? "Initial balance" : "คงเหลือเมื่อแรกเกิด"}:{" "}
                  <strong className="text-gold">{result.techniques.vimshottari.balance_years} ปี</strong>
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {result.techniques.vimshottari.periods.map((d) => (
                    <div
                      key={`${d.lord}-${d.start_iso}`}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                        d.is_current ? "border-gold bg-gold/12" : "border-gold/15 bg-navy/50"
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold text-cream">
                        <span>{d.thai_numeral} {isEn ? d.lord_en : d.lord_th}</span>
                        <span className="text-gold">{d.years.toFixed(1)}y</span>
                      </div>
                      <p className="mt-1 text-[11px] text-muted">
                        {formatShortDate(d.start_iso, isEn)} – {formatShortDate(d.end_iso, isEn)}
                      </p>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted/80">
                  * {isEn ? "Ashtottari Dasha" : "อัษโตตรีทศา"}: {result.techniques.ashtottari.status} — {result.techniques.ashtottari.note}
                </p>
              </div>
            )}

            {techTab === "aspects" && (
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-gold">{isEn ? "Natal Aspects" : "มุมสัมพันธ์ดาวกำเนิด"}</h4>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 text-xs">
                    {result.techniques.aspects.map((a, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded-lg bg-navy/55 px-3 py-1.5">
                        <span className="text-cream">
                          {PLANETS_META[a.planet_a].thai_numeral} {a.name_th} {PLANETS_META[a.planet_b].thai_numeral}
                        </span>
                        <span className="font-mono text-[11px] text-muted">
                          {a.actual_angle}° (orb {a.orb}°)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                {result.transit && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold text-[#7CC4FA]">
                      {isEn ? "Natal ↔ Transit Aspects" : "มุมสัมพันธ์ดาวกำเนิด ↔ ดาวจร"}
                    </h4>
                    <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1 text-xs">
                      {result.natal_transit_aspects.slice(0, 24).map((a, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg bg-navy/55 px-3 py-1.5">
                          <span className="text-cream">
                            {PLANETS_META[a.planet_a].thai_numeral} {a.name_th}{" "}
                            <span className="text-[#7CC4FA]">{PLANETS_META[a.planet_b].thai_numeral}</span>
                          </span>
                          <span className="font-mono text-[11px] text-muted">
                            {a.actual_angle}° (orb {a.orb}°)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {techTab === "meta" && (
              <dl className="grid gap-3 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-navy/55 p-3">
                  <dt className="text-gold">Engine / Ephemeris</dt>
                  <dd className="mt-0.5 text-cream">
                    {result.engine_name} v{result.engine_version} · {result.ephemeris_name} ({result.ephemeris_license})
                  </dd>
                </div>
                <div className="rounded-xl bg-navy/55 p-3">
                  <dt className="text-gold">Ayanamsa ({result.natal.ayanamsa_code})</dt>
                  <dd className="mt-0.5 font-mono text-cream">{result.natal.ayanamsa_deg.toFixed(6)}°</dd>
                </div>
                <div className="rounded-xl bg-navy/55 p-3">
                  <dt className="text-gold">UTC Timestamp / JD (UT)</dt>
                  <dd className="mt-0.5 font-mono text-cream">
                    {result.natal.resolved_time.utc_iso} · JD {result.natal.resolved_time.jd_ut.toFixed(5)}
                  </dd>
                </div>
                <div className="rounded-xl bg-navy/55 p-3">
                  <dt className="text-gold">Input Hash (Reproducibility)</dt>
                  <dd className="mt-0.5 font-mono text-cream">{result.input_hash}</dd>
                </div>
                <div className="rounded-xl bg-navy/55 p-3 sm:col-span-2">
                  <dt className="text-gold">Coordinate Convention</dt>
                  <dd className="mt-0.5 text-cream">{result.coordinate_convention}</dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
