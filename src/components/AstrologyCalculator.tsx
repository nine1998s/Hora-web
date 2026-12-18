"use client";

import { useState } from "react";
import { AlertCircle, Calculator, Compass, Info, Loader2, Sparkles } from "lucide-react";
import type { AstrologyCalculationRecord } from "@/lib/astrology/types";
import { getDictionary, type Locale } from "@/lib/i18n";

export function AstrologyCalculator({ locale = "th" }: { locale?: Locale }) {
  const dict = getDictionary(locale);
  const [date, setDate] = useState("1995-06-14");
  const [time, setTime] = useState("09:30");
  const [wedNight, setWedNight] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AstrologyCalculationRecord | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/astrology/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date,
          time: time || null,
          time_unknown: !time,
          wednesday_night_rahu: wedNight,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Calculation failed");
      setResult(json.calculation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-gold/25 bg-deep-blue p-6 shadow-xl sm:p-8"
      >
        <div className="flex items-start gap-3">
          <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-navy text-gold">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-cream sm:text-2xl">
              {dict.astrology.calculatorTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
              {dict.astrology.calculatorSubtitle}
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="calc-date" className="block text-sm font-medium text-cream">
              {dict.astrology.birthDate}
            </label>
            <input
              id="calc-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
            />
          </div>
          <div>
            <label htmlFor="calc-time" className="block text-sm font-medium text-cream">
              {dict.astrology.birthTime}
            </label>
            <input
              id="calc-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-gold/25 bg-navy px-4 text-cream"
            />
          </div>
        </div>

        <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-xs text-muted hover:text-cream sm:text-sm">
          <input
            type="checkbox"
            checked={wedNight}
            onChange={(e) => setWedNight(e.target.checked)}
            className="h-4 w-4 accent-[#D6B66C]"
          />
          {dict.astrology.wednesdayNight}
        </label>

        {error && (
          <p role="alert" className="mt-4 flex items-center gap-1.5 text-sm text-rose-300">
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
            {error}
          </p>
        )}

        <div className="mt-6">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-semibold text-navy transition-colors hover:bg-gold-light disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {dict.astrology.calculateBtn}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6 rounded-3xl border border-gold/30 bg-navy p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold/15 pb-5">
            <div>
              <p className="text-xs tracking-[0.2em] text-gold uppercase">
                {dict.astrology.resultDayPlanet} · Engine v{result.engine_version}
              </p>
              <h3 className="mt-1 text-2xl font-semibold text-cream">
                {locale === "en"
                  ? `${result.rules.weekday_en} — ${result.rules.ruling_planet.name_en}`
                  : `วัน${result.rules.weekday_th} — ${result.rules.ruling_planet.name_th} (${result.rules.ruling_planet.thaiNumeral})`}
              </h3>
            </div>
            {result.rules.yamm && (
              <div className="rounded-2xl border border-gold/30 bg-deep-blue px-5 py-3 text-sm">
                <p className="flex items-center gap-1.5 text-xs text-gold">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  {dict.astrology.resultYamm}
                </p>
                <p className="mt-1 font-semibold text-cream">
                  {dict.astrology.resultPeriod} {result.rules.yamm.period_number} (
                  {result.rules.yamm.start_time}–{result.rules.yamm.end_time}) ·{" "}
                  {locale === "en"
                    ? result.rules.yamm.ruler.name_en
                    : `${result.rules.yamm.ruler.name_th} (${result.rules.yamm.ruler.thaiNumeral})`}
                </p>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-base font-semibold text-gold">{dict.astrology.resultThaksa}</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {result.rules.thaksa.map((entry) => (
                <div
                  key={entry.position_en}
                  className="rounded-xl border border-gold/15 bg-deep-blue/80 p-4"
                >
                  <p className="text-xs font-semibold text-gold">
                    {locale === "en" ? entry.position_en : entry.position_th}
                  </p>
                  <p className="mt-1 text-base font-semibold text-cream">
                    {locale === "en"
                      ? `${entry.planet.name_en} (${entry.planet.code})`
                      : `${entry.planet.name_th} (${entry.planet.thaiNumeral})`}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {locale === "en" ? entry.meaning_en : entry.meaning_th}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gold/15 bg-deep-blue/60 p-5 text-sm text-cream/90">
            <p className="font-medium">
              {locale === "en" ? result.interpretation.summary_en : result.interpretation.summary_th}
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-xs text-muted sm:text-sm">
              {(locale === "en"
                ? result.interpretation.key_points_en
                : result.interpretation.key_points_th
              ).map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Honest Ephemeris Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-500/8 p-5 text-xs leading-relaxed text-muted sm:text-sm">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
        <div>
          <p className="font-semibold text-cream">{dict.astrology.ephemerisNoticeTitle}</p>
          <p className="mt-1">{dict.astrology.ephemerisNoticeBody}</p>
        </div>
      </div>
    </div>
  );
}
