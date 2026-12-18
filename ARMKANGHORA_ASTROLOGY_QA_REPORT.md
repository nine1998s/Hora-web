# ARMKANGHORA — Thai Astrology Engine QA & Accuracy Report

**Date:** 2026-12-18  
**Engine:** `ARMKANGHORA Thai Astrology Engine v1.0.0-beta`  
**Ephemeris:** `astronomy-engine@2.1.19` (VSOP87/ELP2000, **MIT License**, zero native dependencies)  
**Next.js / Runtime:** Next.js `16.5.3` (Turbopack), Node.js `v24.19.0`  
**Overall Status:** `UNVERIFIED` against external MyHora outputs (core astronomical & unit tests **PASS**)

---

## A. Executive Summary

- Built an independent, modular Thai Astrology Calculation Engine under `src/modules/thai-astrology/`, leaving the existing verified 112-chart Horathainu engine (`hora-engine.mjs`, `horathainu-data.js`, `/[locale]/horary`) completely untouched.
- Integrated into `/th/astrology` and `/en/astrology` via `ThaiAstrologyStudio` and a precision concentric SVG chart (`ThaiHoroscopeWheel`) inspired by the traditional multi-ring Thai wheel layout (Aries centered at 12 o'clock, counter-clockwise).
- Added server-side validated & rate-limited API endpoint `POST /api/thai-astrology/calculate` and 15-table PostgreSQL/Supabase migration `supabase/migrations/004_thai_astrology_engine.sql`.
- Built the 30-case MyHora benchmark harness under `tests/benchmark/myhora/`. Because independently captured MyHora reference outputs are not yet recorded, all 30 benchmark cases are honestly classified as **`UNVERIFIED`** (zero fabricated expected values).

---

## B. Implemented Features

- **Phase 1 — Core:** Birth chart (BE/CE, leap year, exact/approximate/unknown time), historical IANA timezone + DST resolution (`Intl.DateTimeFormat`), searchable location presets (Thai provinces + international cities) + manual lat/lon, planetary positions (Sun–Pluto, Mean/True Rahu, South Node / Thai Ketu), Ascendant (Astronomical Sidereal, Astronomical Tropical, Thai Anto-nati sunrise-based), Houses (Whole Sign, Equal, Sripati Bhava), Transit chart (current/historical/future) + overlay ring.
- **Phase 2 — Thai Astrology:** ทักษา & มหาทักษาจร (with Wednesday-night Rahu toggle), ตรีวัย, ตนุเศษ, นวางค์จักร (D9), ตรียางค์จักร (D3), ทศมังศ์ (D10), วิมโสตรีทศา (120-year Mahadasha + current Antardashas), มุมสัมพันธ์ดาว (Natal & Natal↔Transit: 0°/60°/90°/120°/180°).

---

## C. Calculation Methods

1. **Nirayana (`nirayana`):** Apparent geocentric true ecliptic-of-date positions from `astronomy-engine` (`SunPosition`, `EclipticGeoMoon`, `GeoVector` + `Rotation_EQJ_ECT`) minus the selected Ayanamsa. Speed and retrograde flags (`พ`) computed via ±6h central finite difference.
2. **Classical Suriyayatra (`suriyayatra`):** Independent classical implementation using Chulasakarat epoch `JD 1954168.050762`, 800-year solar ratio `292,207` days, Ahargana (หรคุณ), and mean + single-term Manda equation of center. Clearly labeled as pending full Sīghra table verification against MyHora.
3. **Ayanamsa:** Lahiri/Chitrapaksha (`23.8530556°` at J2000), Fagan-Bradley (`24.7364°`), B.V. Raman (`22.4167°`), Krishnamurti KP (`23.7767°`), and Tropical (`0°`) using IAU precession rate `50.290966"/yr`.

---

## D. Ephemeris Configuration & Licensing

- **Library evaluated & rejected:** `swisseph` / `swisseph-v2` — dual-licensed AGPL-3.0 / commercial (incompatible with closed-source SaaS without paid license) and requires native C++ binaries unsuitable for standard Vercel serverless functions.
- **Library selected:** `astronomy-engine@2.1.19` — **MIT License** (commercial-friendly, pure JS/TS, zero native dependencies, Vercel serverless compatible, ±1 arcminute accuracy for major bodies).

---

## E. Benchmark Dataset

- **Location:** `tests/benchmark/myhora/reference-cases.json`
- **Total Cases Defined:** 30 (spanning 1950s–2026, leap years, month/year boundaries, midnight/sunrise/noon/sunset/late-night, Bangkok, Chiang Mai, Chiang Rai, Phuket, Songkhla, Khon Kaen, Ubon Ratchathani, Chonburi, Rayong, London BST, New York EST/EDT, Tokyo, Sydney AEDT, Suriyayatra, Lahiri/Fagan-Bradley/Raman/KP, and same-day/historical/future transits).
- **Verified Captures Recorded:** **0 / 30** (all 30 have `myhora_output: null` and status `UNVERIFIED`).

---

## F. Comparison & Test Results

### Required QA Table 1 — Test Group Summary

| Test Group | Total | Passed | Failed | Unverified |
|---|---:|---:|---:|---:|
| Date and Time | 2 | 2 | 0 | 0 |
| Timezone | 1 | 1 | 0 | 0 |
| Planetary Positions | 2 | 2 | 0 | 0 |
| Ayanamsa | 1 | 1 | 0 | 0 |
| Ascendant | 1 | 1 | 0 | 0 |
| House System | 1 | 1 | 0 | 0 |
| Transit | 1 | 1 | 0 | 0 |
| Divisional Charts | 1 | 1 | 0 | 0 |
| MyHora Benchmark | 30 | 0 | 0 | 30 |

*(Note: All 8 test blocks in `tests/thai-astrology.test.ts` passed; overall Vitest suite: **7/7 files, 31/31 tests passed**. Separate Horathainu 112-chart suite: **143/143 passed**.)*

### Required QA Table 2 — Sample Reference Case Comparison

| Reference Case | Method | Planet | MyHora | ARMKANGHORA | Difference | Status |
|---|---|---|---|---|---|---|
| MH-01 (1956-03-21) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-05 (1995-05-15) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-10 (2026-12-15) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-17 (London BST) | nirayana/lahiri | sun | — | see `benchmark-report.md` | — | UNVERIFIED |
| MH-22 (1995-05-15) | suriyayatra | sun | — | see `benchmark-report.md` | — | UNVERIFIED |

*(Full 30-row output table is generated in `tests/benchmark/myhora/benchmark-report.md` and `tests/benchmark/myhora/mismatch-report.json` via `node tests/benchmark/myhora/benchmark-runner.mjs`.)*

---

## G–J. Planetary, Ascendant, House Differences & Failed Cases

- **Failed Cases:** 0 (no `FAIL` classifications because no independent MyHora expected outputs have been populated yet).
- **Independent Astronomical Anchor Check (PASS):** Vernal Equinox `2000-03-20 07:35 UTC` → ARMKANGHORA Tropical Sun within `< 0.05°` of `0°`, Sidereal Lahiri Sun within `< 0.1°` of `336.144°`.
- **Spherical Ascendant Quadrant Check (PASS):** `RAMC = 0°` (equator) → `~90°`; `RAMC = 270°` → `~0°`.

---

## K. Root Cause Analysis (Expected Future Deltas)

Once MyHora reference values are entered, minor differences may stem from:
1. True vs Mean Ayanamsa (nutation in longitude ~±17") and exact Lahiri/KP epoch anchor.
2. Classical Suriyayatra Sīghra (ศีฆรผล) tables and almanac-specific epoch offsets (currently only mean + manda are implemented).
3. Thai Ketu (เกตุไทย) epoch constant vs South Node (Rahu + 180°).
4. Anto-nati (อันโตนาที) local sunrise atmospheric refraction vs fixed 06:00 table conventions.

---

## L. Unverified & Not Implemented Features

- **MyHora Benchmark (30 cases):** `UNVERIFIED` — requires manual capture from https://myhora.com/astrology/thai.aspx and pasting into `tests/benchmark/myhora/reference-cases.json`.
- **อัษโตตรีทศา (Ashtottari Dasha, 108-year):** `NOT IMPLEMENTED` — pending verified Abhijit/Ardra-start rule documentation.
- **Interactive Map Coordinate Picker:** `NOT IMPLEMENTED` — replaced by searchable Thai/international location presets + manual lat/lon inputs (no third-party map API key required).
- **สิบลัคนา / ดิถีจันทรคติ:** `NOT IMPLEMENTED` — pending verified specification.

---

## M. Remaining Limitations

- Calculations are performed on-demand via `POST /api/thai-astrology/calculate` (not yet persisted to the 15 new Supabase tables until `supabase/migrations/004_thai_astrology_engine.sql` is executed and customer save UI is enabled).
- Classical Suriyayatra outer planets (Uranus/Neptune/Pluto) are intentionally omitted in `suriyayatra` mode as they are not part of classical Suriyayatra.
- Automated live browser visual check of `/th/astrology` could not run (`DevToolsActivePort` unavailable in this environment).

---

## N. Build & Deployment Readiness

- **TypeScript (`npx.cmd tsc --noEmit`):** PASS (0 errors)
- **ESLint (`npm run lint`):** PASS (0 errors, 0 warnings)
- **Vitest (`npm test`):** PASS (7/7 files, 31/31 tests)
- **MyHora Benchmark Runner:** PASS execution (`30/30 UNVERIFIED`)
- **Next.js Production Build (`npm run build`):** PASS (compiled in 2.6s, 50/50 pages)
- **Readiness Verdict:** **READY FOR BETA DEPLOYMENT** (with clear `UNVERIFIED` disclosure banner). Do **not** claim exact parity with MyHora until all 30 reference cases are captured and pass `benchmark-runner.mjs`.
