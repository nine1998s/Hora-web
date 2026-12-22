"use client";

import { Compass, RotateCcw, Sparkles } from "lucide-react";
import { HOUSES_META, PLANETS_META, ZODIAC_SIGNS_META } from "../constants";
import type { AspectRecord, ChartSnapshot, PlanetCode } from "../types";

export type WheelSelection =
  | { kind: "none" }
  | { kind: "zodiac"; signIndex: number }
  | { kind: "planet"; code: PlanetCode }
  | { kind: "house"; houseNumber: number }
  | { kind: "ascendant" };

export function WheelInspectorPanel({
  natal,
  aspects,
  selection,
  method = "nirayana",
  onSelect,
  onReset,
  locale = "th",
}: {
  natal: ChartSnapshot;
  aspects: AspectRecord[];
  selection: WheelSelection;
  method?: "nirayana" | "suriyayatra";
  onSelect: (next: WheelSelection) => void;
  onReset: () => void;
  locale?: "th" | "en";
}) {
  const isEn = locale === "en";
  const asc = natal.ascendant;
  const ascSign = asc?.sign_index ?? null;

  const header = (title: string, subtitle: string) => (
    <div className="flex items-start justify-between gap-2 border-b border-gold/20 pb-3">
      <div>
        <p className="text-[10px] font-semibold tracking-[0.2em] text-gold uppercase">
          {subtitle}
        </p>
        <h4 className="mt-0.5 text-base font-semibold text-cream">{title}</h4>
      </div>
      {selection.kind !== "none" && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex h-7 items-center gap-1 rounded-full border border-gold/30 px-2.5 text-[11px] text-muted transition-colors hover:border-gold hover:text-gold"
        >
          <RotateCcw className="h-3 w-3" />
          {isEn ? "Overview" : "ภาพรวม"}
        </button>
      )}
    </div>
  );

  // Overview Telemetry (matches Observatory concept right panel)
  if (selection.kind === "none") {
    return (
      <div className="flex h-full flex-col justify-between space-y-4">
        {header(
          isEn ? "Observatory Telemetry" : "ข้อมูลดาราศาสตร์ดวงจักร",
          "ARMKANGHORA OBSERVATORY"
        )}
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-gold/20 bg-navy/60 px-3 py-2">
            <span className="text-muted">{isEn ? "Ascendant" : "ลัคนา"}</span>
            {asc ? (
              <button
                type="button"
                onClick={() => onSelect({ kind: "ascendant" })}
                className="font-semibold text-gold hover:underline"
              >
                {isEn ? ZODIAC_SIGNS_META[asc.sign_index].en : ZODIAC_SIGNS_META[asc.sign_index].th}{" "}
                <span className="font-mono">{asc.dms.short}</span>
              </button>
            ) : (
              <span className="text-muted">—</span>
            )}
          </div>
          <div className="max-h-[300px] space-y-1 overflow-y-auto pr-1 [scrollbar-color:rgba(214,182,108,0.45)_transparent] [scrollbar-width:thin]">
            {natal.planets.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => onSelect({ kind: "planet", code: p.code })}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-gold/10"
              >
                <span className="flex items-center gap-2 font-medium text-cream">
                  <span
                    className="inline-block w-4 text-center text-base leading-none font-bold"
                    style={{ color: PLANETS_META[p.code].color, fontFamily: "var(--font-charm), serif" }}
                  >
                    {p.thai_numeral}
                  </span>
                  <span>{isEn ? p.name_en : p.name_th}</span>
                  {p.is_retrograde && (
                    <span className="rounded bg-amber-500/20 px-1 text-[9px] text-amber-300">พ</span>
                  )}
                </span>
                <span className="font-mono text-[11px] text-muted">
                  {ZODIAC_SIGNS_META[p.sign_index].short_th} {p.dms.short}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1 border-t border-gold/15 pt-3 font-mono text-[10px] text-muted">
          <div className="flex justify-between">
            <span>{method === "suriyayatra" ? "CALENDAR" : "AYANAMSA"}</span>
            <span className="text-gold/90">
              {method === "suriyayatra"
                ? "SURIYAYATRA (สุริยยาตร์)"
                : `${natal.ayanamsa_code.toUpperCase()} (${natal.ayanamsa_deg.toFixed(4)}°)`}
            </span>
          </div>
          <div className="flex justify-between">
            <span>COORDS</span>
            <span>
              {natal.latitude.toFixed(3)}°N · {natal.longitude.toFixed(3)}°E
            </span>
          </div>
          <p className="pt-1 font-sans text-[11px] text-muted/80">
            <Sparkles className="mr-1 inline h-3 w-3 text-gold" />
            {isEn
              ? "Click any zodiac, planet, house, or ลั to zoom & inspect."
              : "คลิกราศี ดาว เรือนชะตา หรือ ลั เพื่อซูมและดูรายละเอียด"}
          </p>
        </div>
      </div>
    );
  }

  // Planet Focus
  if (selection.kind === "planet") {
    const p = natal.planets.find((x) => x.code === selection.code);
    if (!p) return null;
    const relAspects = aspects.filter((a) => a.planet_a === p.code || a.planet_b === p.code);
    return (
      <div className="space-y-4">
        {header(
          `${p.thai_numeral} ${isEn ? p.name_en : p.name_th} (${p.symbol})`,
          isEn ? "PLANET FOCUS" : "โฟกัสดาวพระเคราะห์"
        )}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Zodiac" : "ราศี"}</dt>
            <dd className="font-semibold text-gold">
              {isEn ? ZODIAC_SIGNS_META[p.sign_index].en : ZODIAC_SIGNS_META[p.sign_index].th}
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Degree" : "องศา-ลิปดา"}</dt>
            <dd className="font-mono font-semibold text-cream">{p.dms.formatted}</dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Nakshatra / Pada" : "นักษัตร / บาท"}</dt>
            <dd className="text-cream">
              {p.nakshatra_th} · {p.pada}
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Roek / Motion" : "ฤกษ์ / การโคจร"}</dt>
            <dd className="text-cream">
              {p.roek_th}{" "}
              {p.is_retrograde && <span className="text-amber-300">(พ)</span>}
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "House" : "ภพเรือน"}</dt>
            <dd className="text-cream">
              {p.house_number}. {HOUSES_META[p.house_number - 1].th}
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">D9 / D3 / D10</dt>
            <dd className="text-[11px] text-cream">
              {ZODIAC_SIGNS_META[p.navamsa_sign].short_th} /{" "}
              {ZODIAC_SIGNS_META[p.drekkana_sign].short_th} /{" "}
              {ZODIAC_SIGNS_META[p.dasamsa_sign].short_th}
            </dd>
          </div>
        </dl>
        <div className="space-y-1.5 text-xs">
          <p className="text-[10px] font-semibold tracking-wider text-gold uppercase">
            {isEn ? `Aspects (${relAspects.length})` : `มุมสัมพันธ์ (${relAspects.length})`}
          </p>
          {relAspects.length === 0 ? (
            <p className="text-muted">{isEn ? "No major aspects within orb." : "ไม่มีมุมสัมพันธ์หลัก"}</p>
          ) : (
            <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
              {relAspects.map((a, i) => {
                const other = a.planet_a === p.code ? a.planet_b : a.planet_a;
                const om = PLANETS_META[other];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => onSelect({ kind: "planet", code: other })}
                    className="flex w-full items-center justify-between rounded-lg bg-navy/55 px-2.5 py-1.5 text-left hover:bg-gold/10"
                  >
                    <span className="text-cream">
                      {a.name_th} · {om.thai_numeral} {isEn ? om.name_en : om.name_th}
                    </span>
                    <span className="font-mono text-[10px] text-muted">orb {a.orb}°</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <p className="font-mono text-[10px] text-muted">
          Lon: {p.longitude.toFixed(4)}° · Speed: {p.speed_deg_per_day?.toFixed(4) ?? "—"}°/d
        </p>
      </div>
    );
  }

  // Zodiac Focus
  if (selection.kind === "zodiac") {
    const z = ZODIAC_SIGNS_META[selection.signIndex];
    const ruler = PLANETS_META[z.ruler];
    const occupants = natal.planets.filter((p) => p.sign_index === z.index);
    const houseNum = ascSign !== null ? ((z.index - ascSign + 12) % 12) + 1 : null;
    return (
      <div className="space-y-4">
        {header(`${z.symbol}\uFE0E ${z.th} — ${z.en}`, isEn ? "ZODIAC SECTOR" : "โฟกัสราศี")}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Span" : "ช่วงองศา"}</dt>
            <dd className="font-mono text-cream">
              {z.index * 30}° – {(z.index + 1) * 30}°
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Element" : "ธาตุ"}</dt>
            <dd className="text-cream">{isEn ? z.element_en : `ธาตุ${z.element_th}`}</dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Ruler" : "ดาวเจ้าเรือน"}</dt>
            <dd className="text-gold">
              {ruler.thai_numeral} {isEn ? ruler.name_en : ruler.name_th}
            </dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "House" : "ภพเรือน"}</dt>
            <dd className="text-cream">
              {houseNum ? `${houseNum}. ${HOUSES_META[houseNum - 1].th}` : "—"}
            </dd>
          </div>
        </dl>
        <div className="space-y-1.5 text-xs">
          <p className="text-[10px] font-semibold tracking-wider text-gold uppercase">
            {isEn ? `Planets in ${z.en}` : `ดาวสถิตในราศี${z.th}`}
          </p>
          {ascSign === z.index && (
            <button
              type="button"
              onClick={() => onSelect({ kind: "ascendant" })}
              className="flex w-full items-center justify-between rounded-lg border border-gold/35 bg-gold/10 px-2.5 py-1.5 text-gold"
            >
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-gold/60 bg-ivory p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/images/astrology/lagna-glyph.png" alt="ลั" className="h-3.5 w-3.5 object-contain" />
                </span>
                {isEn ? "Ascendant" : "ลัคนา"}
              </span>
              <span className="font-mono">{asc?.dms.short}</span>
            </button>
          )}
          {occupants.length === 0 && ascSign !== z.index ? (
            <p className="text-muted">{isEn ? "No natal planets in this sign." : "ไม่มีดาวกำเนิดสถิต"}</p>
          ) : (
            occupants.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => onSelect({ kind: "planet", code: p.code })}
                className="flex w-full items-center justify-between rounded-lg bg-navy/55 px-2.5 py-1.5 hover:bg-gold/10"
              >
                <span className="text-cream">
                  {p.thai_numeral} {isEn ? p.name_en : p.name_th}
                </span>
                <span className="font-mono text-muted">{p.dms.short}</span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // House Focus
  if (selection.kind === "house") {
    const hMeta = HOUSES_META[selection.houseNumber - 1];
    const signIdx = ascSign !== null ? (ascSign + selection.houseNumber - 1) % 12 : selection.houseNumber - 1;
    const z = ZODIAC_SIGNS_META[signIdx];
    const ruler = PLANETS_META[z.ruler];
    const rulerPos = natal.planets.find((p) => p.code === z.ruler);
    const occupants = natal.planets.filter((p) => p.house_number === selection.houseNumber);
    return (
      <div className="space-y-4">
        {header(`${selection.houseNumber}. ${hMeta.th} — ${hMeta.en}`, isEn ? "HOUSE FOCUS" : "โฟกัสภพเรือน")}
        <dl className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Sign" : "ราศี"}</dt>
            <dd className="text-gold">{isEn ? z.en : z.th}</dd>
          </div>
          <div className="rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "House Ruler" : "เจ้าเรือน"}</dt>
            <dd className="text-cream">
              {ruler.thai_numeral} {isEn ? ruler.name_en : ruler.name_th}
              {rulerPos && (
                <span className="block text-[10px] text-muted">
                  → {HOUSES_META[rulerPos.house_number - 1].th}
                </span>
              )}
            </dd>
          </div>
        </dl>
        <div className="space-y-1.5 text-xs">
          <p className="text-[10px] font-semibold tracking-wider text-gold uppercase">
            {isEn ? "Occupants" : "ดาวในภพนี้"}
          </p>
          {occupants.length === 0 ? (
            <p className="text-muted">{isEn ? "No natal planets." : "ไม่มีดาวสถิต"}</p>
          ) : (
            occupants.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => onSelect({ kind: "planet", code: p.code })}
                className="flex w-full items-center justify-between rounded-lg bg-navy/55 px-2.5 py-1.5 hover:bg-gold/10"
              >
                <span className="text-cream">
                  {p.thai_numeral} {isEn ? p.name_en : p.name_th}
                </span>
                <span className="font-mono text-muted">{p.dms.short}</span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // Ascendant Focus
  if (!asc) return null;
  const az = ZODIAC_SIGNS_META[asc.sign_index];
  return (
    <div className="space-y-4">
      {header(`ลั ${isEn ? az.en : `ลัคนา${az.th}`}`, isEn ? "ASCENDANT FOCUS" : "โฟกัสลัคนา")}
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-navy/60 p-2.5">
          <dt className="text-[10px] text-muted">{isEn ? "Degree" : "องศา-ลิปดา"}</dt>
          <dd className="font-mono font-semibold text-gold">{asc.dms.formatted}</dd>
        </div>
        <div className="rounded-xl bg-navy/60 p-2.5">
          <dt className="text-[10px] text-muted">{isEn ? "Longitude" : "ลองจิจูด"}</dt>
          <dd className="font-mono text-cream">{asc.longitude.toFixed(4)}°</dd>
        </div>
        <div className="rounded-xl bg-navy/60 p-2.5">
          <dt className="text-[10px] text-muted">{isEn ? "Nakshatra" : "นักษัตร"}</dt>
          <dd className="text-cream">{asc.nakshatra_th}</dd>
        </div>
        <div className="rounded-xl bg-navy/60 p-2.5">
          <dt className="text-[10px] text-muted">{isEn ? "Roek / Pada" : "ฤกษ์ / บาท"}</dt>
          <dd className="text-cream">
            {asc.roek_th} · {asc.pada}
          </dd>
        </div>
        {asc.lmt_time_str && (
          <div className="col-span-2 rounded-xl bg-navy/60 p-2.5">
            <dt className="text-[10px] text-muted">{isEn ? "Local Mean Time (LMT)" : "เวลาท้องถิ่น (LMT)"}</dt>
            <dd className="font-mono text-gold">
              {asc.lmt_time_str}{" "}
              <span className="text-[10px] text-muted">
                (Δ {asc.lmt_correction_minutes !== undefined && asc.lmt_correction_minutes > 0 ? "+" : ""}
                {asc.lmt_correction_minutes} {isEn ? "min" : "นาที"})
              </span>
            </dd>
          </div>
        )}
      </dl>
      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
        {asc.convention_note}
      </p>
    </div>
  );
}
