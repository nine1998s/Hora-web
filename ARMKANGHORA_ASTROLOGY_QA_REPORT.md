# ARMKANGHORA — Thai Astrology Engine QA & Accuracy Audit Report

**Audit Date:** 2026-12-18 (Phase 2: Scientific Validation & Production Verification)  
**Engine:** `ARMKANGHORA Thai Astrology Engine v1.0.0-beta`  
**Ephemeris:** `astronomy-engine@2.1.19` (VSOP87/ELP2000, **MIT License**, zero native dependencies)  
**Allowed Statuses:** `PASS` | `FAIL` | `UNVERIFIED` | `NOT IMPLEMENTED` | `INCOMPATIBLE METHOD`

---

## A. Executive Summary

- **Live Production Deployment (`89ba727`):** **`FAIL`** — `https://horaweb.vercel.app` is currently serving an **older deployment (`cf64699`)** (`x-vercel-cache: HIT`). `/th/astrology`, `/en/astrology`, and `/th/horary` return `200`, but do **not** contain `ThaiAstrologyStudio` (nor `f4a8d9e`'s `celestial-canvas`), and `POST /api/thai-astrology/calculate` returns **`404 Not Found`**. On the local server (`http://localhost:3000`), `POST /api/thai-astrology/calculate` succeeds (`ok: true`, 10 planets).
- **Nirayana Astronomical Calculations (`astronomy-engine`):** **`PASS`** against independent USNO/almanac events (2024 June solstice `90.0000°`, 2020 Great Conjunction `0.0005°` separation, 2000 New Moon `0.0028°` diff, Mercury & Venus retrograde flags, Lahiri Ayanamsa within `0.0085°` at 1956 and `0.00024°` at 2020).
- **Defects Found & Fixed During Phase 2 Audit:**
  1. `time.ts` `approxDeltaTSeconds` (1900–1986) was off by `+42.8s` (1950) and `+61.6s` (1970) → **FIXED** with NASA/Espenak & Meeus piecewise polynomials (`±2s`).
  2. `time.ts` `toDms(29.99999)` rounded up to `30° 00' 00"` → **FIXED** (clamped to `29° 59' 59"` within a 30° sign).
  3. `suriyayatra.ts` approximated `revPer800` & `epochLon` caused `-52°` Moon, `+159°` Mars, `-74°` Jupiter drift → **FIXED** by switching to exact Surya Siddhanta Mahayuga constants from Kali Yuga `JD 588465.5` for Sun, Moon, Rahu, and Thai Ketu, and **omitting** Mars/Mercury/Jupiter/Venus/Saturn (`NOT IMPLEMENTED`) until verified Sīghra (ศีฆรผล) tables are added.
  4. `ThaiAstrologyStudio.tsx` transit longitude was `<input type="hidden">` → **FIXED** to a visible editable number input.
- **MyHora Benchmark (30 cases):** **`UNVERIFIED`** (`0/30` verified; zero fabricated reference outputs).

---

## B. Production Deployment Verification (`https://horaweb.vercel.app`)

| Endpoint / Check | Expected | Actual | Status |
|---|---|---|---|
| `GET /th/astrology` | `200` + `ThaiAstrologyStudio` | `200` (`62,998` bytes, old page without `astronomy-engine`) | FAIL |
| `GET /en/astrology` | `200` + `Calculate Chart` | `200` (`63,199` bytes, old page) | FAIL |
| `GET /th/horary` | `200` | `200` (`72,364` bytes) | PASS |
| `GET /api/services` | `200` | `200` | PASS |
| `POST /api/thai-astrology/calculate` | `200` JSON | `404 Not Found` (stale deploy `cf64699`) | FAIL |
| `POST /api/thai-astrology/calculate` (invalid) | `400` | `404 Not Found` | FAIL |
| Local `POST /api/thai-astrology/calculate` | `200` JSON | `200` (`ok: true`, `10` planets) | PASS |
| Browser console & mobile visual audit | No runtime errors | Not executed (`DevToolsActivePort` unavailable) | UNVERIFIED |

**Suspected Root Cause:** Vercel did not deploy commits `f4a8d9e`, `29d80c1`, or `89ba727` automatically (likely because local `git config user.email` differs from the GitHub/Vercel account owner email, or a queued/failed deploy requires manual approval/Redeploy in Vercel Dashboard).

---

## C. Independent Mathematical Verification (Nirayana & Time)

| Test Vector (Independent Reference) | Reference Value | ARMKANGHORA Output | Difference | Status |
|---|---:|---:|---:|---|
| 2024-06-20 20:51 UTC Summer Solstice (Sun Tropical) | `90.0000°` | `90.0000°` | `0.0000°` | PASS |
| 2020-12-21 18:20 UTC Great Conjunction (Jupiter / Saturn) | `~300.48°` | `300.4857° / 300.4862°` | `0.0005°` sep | PASS |
| 2000-01-06 18:14 UTC New Moon (Moon − Sun) | `0.0000°` | `285.7343° − 285.7315°` | `+0.0028°` | PASS |
| 2000-03-20 07:35 UTC Vernal Equinox (Sun Tropical) | `0.0000°` | `< 0.05°` | `< 0.05°` | PASS |
| 2024-04-15 Mercury Retrograde | `true` (neg speed) | `true` (`-0.7060°/d`) | — | PASS |
| 2025-03-20 Venus Retrograde | `true` (neg speed) | `true` (`-0.6186°/d`) | — | PASS |
| Lahiri Ayanamsa 1956-03-21 (`JD 2435553.5`) | `23.25000°` | `23.24149°` | `-0.00851°` | PASS |
| Lahiri Ayanamsa 2000-01-01 (`JD 2451545.0`) | `23.85306°` | `23.85306°` | `0.00000°` | PASS |
| Lahiri Ayanamsa 2020-01-01 (`JD 2458849.5`) | `24.13220°` | `24.13244°` | `+0.00024°` | PASS |
| ΔT 1950 / 1970 / 1986 (post-fix Espenak & Meeus) | `29.1s / 40.2s / 54.9s` | Within `±2s` | `≤ 2.0s` | PASS |
| `toDms(29.99999)` sign boundary (post-fix) | `29° 59' 59"` | `29° 59' 59"` | `0"` | PASS |
| Bangkok Sunrise 2026-12-18 06:36 (Sun / AstroAsc / AntoAsc) | `~241.8°` | `241.816° / 241.217° / 242.083°` | `0.60°` (refraction) | PASS |

---

## D. Suriyayatra Validation Status

| Component | Basis / Constants | Status |
|---|---|---|
| Chula Sakarat (`จ.ศ.`) & Harakhun (`หรคุณ`) | `CE - 638`, `floor(JD - 1954168.050762)` | UNVERIFIED |
| Sun (`อาทิตย์`) | Surya Siddhanta `4,320,000 / 1,577,917,828` from Kali Yuga `JD 588465.5` + manda | UNVERIFIED |
| Moon (`จันทร์`) | Surya Siddhanta `57,753,336 / 1,577,917,828` + manda | UNVERIFIED |
| Rahu (`ราหู`) | Surya Siddhanta `-232,238 / 1,577,917,828` (retrograde) | UNVERIFIED |
| Thai Ketu (`เกตุไทย`) | `-2,829,600 / 1,577,917,828` (`524 rev / 800 yr`) | UNVERIFIED |
| Mars, Mercury, Jupiter, Venus, Saturn (Sīghra `ศีฆรผล`) | Omitted in Phase 2 audit (prior mean-only drifted `40°–159°`) | NOT IMPLEMENTED |
| Uranus, Neptune, Pluto | Not part of classical Suriyayatra | NOT IMPLEMENTED |

---

## E. Database Audit (`004_thai_astrology_engine.sql`)

- **Migration Status:** **`PASS`** — Read-only verification against Supabase confirmed all **15/15 tables exist** (`0` missing). No production migration was executed during this audit.
- **Row Level Security (RLS) Live Check:** **`PASS`**
  - All 12 private tables (`astrology_profiles`, `birth_locations`, `birth_information`, `transit_inputs`, `astrology_calculations`, `planetary_positions`, `ascendant_results`, `house_positions`, `astrology_reports`, `benchmark_cases`, `benchmark_results`, `astrology_audit_logs`): `anon` `SELECT` returned `0` rows; `anon` `INSERT` blocked (`write_blocked=true`).
  - Public metadata tables (`calculation_methods`: 2 rows, `ayanamsa_settings`: 5 rows): `anon` `SELECT` allowed; `anon` `INSERT` blocked.
- **Persistent Calculation History:** **`NOT IMPLEMENTED`** — `POST /api/thai-astrology/calculate` currently computes on-demand and returns JSON without persisting rows to the 15 new tables.

---

## F. Required QA Tables

### Table 1 — Test Group Summary

| Test Group | Total | Passed | Failed | Unverified |
|---|---:|---:|---:|---:|
| Date and Time | 3 | 3 | 0 | 0 |
| Timezone | 1 | 1 | 0 | 0 |
| Planetary Positions | 3 | 3 | 0 | 0 |
| Ayanamsa | 2 | 2 | 0 | 0 |
| Ascendant | 1 | 1 | 0 | 0 |
| House System | 1 | 1 | 0 | 0 |
| Transit | 1 | 1 | 0 | 0 |
| Divisional Charts | 1 | 1 | 0 | 0 |
| MyHora Benchmark | 30 | 0 | 0 | 30 |

### Table 2 — MyHora Benchmark Sample (Full 30 rows in `tests/benchmark/myhora/benchmark-report.md`)

| Reference Case | Method | Planet | MyHora | ARMKANGHORA | Difference | Status |
|---|---|---|---|---|---|---|
| MH-01 (1956-03-21) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-05 (1995-05-15) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-10 (2026-12-15) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-17 (London BST) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-22 (1995-05-15) | suriyayatra | sun | — | see `benchmark-report.md` | — | UNVERIFIED |

*(See `tests/benchmark/myhora/COLLECTION_WORKFLOW.md` for the step-by-step manual capture workflow.)*

---

## G. Security Findings & Recommended Next Actions

1. **No secret leaks or RLS bypasses found** (`PASS`). `POST /api/thai-astrology/calculate` enforces Zod validation and 60 req/min/IP rate limiting.
2. **Action 1 (Immediate — Production):** Open Vercel Dashboard → `horaweb` → **Deployments**, inspect why commits after `cf64699` were not deployed (verify GitHub author email / webhook), and click **Redeploy** on the latest `main` commit. Re-test `POST https://horaweb.vercel.app/api/thai-astrology/calculate`.
3. **Action 2 (Benchmark):** Capture real outputs for `MH-01`..`MH-30` from `myhora.com/astrology/thai.aspx` following `COLLECTION_WORKFLOW.md` and run `node tests/benchmark/myhora/benchmark-runner.mjs`.
4. **Action 3 (Future Phase):** Implement classical Sīghra tables for Suriyayatra 5 planets (once benchmark references exist) and optional Ashtottari Dasha / saved chart persistence to Supabase.
