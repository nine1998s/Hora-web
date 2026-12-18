# MyHora Benchmark — Data Collection Workflow

Use this workflow to populate `tests/benchmark/myhora/reference-cases.json` with independently captured outputs from https://myhora.com/astrology/thai.aspx.

> **Integrity & Compliance Rules:**
> - Enter inputs manually on the public MyHora page (do not bypass CAPTCHAs, rate limits, or call undocumented private APIs).
> - Never guess, interpolate, or fabricate MyHora values.
> - Only compare cases whose **calendar method**, **Ayanamsa**, and **Ascendant method** match `myhora_settings` in `reference-cases.json`.

## Steps per Case (`MH-01` .. `MH-30`)

1. Open https://myhora.com/astrology/thai.aspx in your browser.
2. Select the exact calendar method and Ayanamsa listed in `reference-cases.json` under `config` (e.g., `นิรายนะ` + `ลาหิรี`).
3. Enter the exact birth date, time (including seconds if supported), latitude, longitude, and UTC offset/timezone for the case.
4. Record each planet's **decimal sidereal longitude** `sign_index * 30 + deg + min/60 + sec/3600` (0° = เมษ, 30° = พฤษภ, ..., 330° = มีน) and Ascendant (`ลัคนา`).
5. Replace `"myhora_output": null` in `reference-cases.json` with:
   ```json
   "myhora_output": {
     "ascendant": 123.4567,
     "planets": {
       "sun": 30.1234,
       "moon": 215.6789,
       "mars": 110.2345,
       "mercury": 42.3456,
       "jupiter": 229.4567,
       "venus": 14.5678,
       "saturn": 328.6789,
       "rahu": 191.7890,
       "ketu": 11.7890
     }
   },
   "capture_date": "2026-12-18",
   "evidence": "Screenshot / notes of MyHora settings"
   ```
6. Run the benchmark suite:
   ```bash
   node tests/benchmark/myhora/benchmark-runner.mjs
   ```
7. Review generated `benchmark-report.md` and `mismatch-report.json`. Any case with `abs_deg > tolerance` is flagged `FAIL`; any mismatched settings are flagged `INCOMPATIBLE METHOD`.
