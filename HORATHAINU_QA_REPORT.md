# ARMKANGHORA — ดวงยามโหรทายหนู (Horathainu) QA Report

**Generated:** 2026-12-18T06:09:00.055Z  
**Engine Version:** `1.0.0-verified`  
**Source JSON SHA-256:** `28d32283d6d59b0eae490e568f15c03daf2f5c8f495c4fea0af17c903cc4723f` (unmodified authoritative file, 57,775 bytes)  
**Node.js:** v24.19.0

---

## A. Executive Summary

- **Implementation Status:** Complete — authoritative 112-chart lookup engine (`hora-engine.mjs`), deep-frozen validated data layer (`horathainu-data.js`), interactive 12-cell counter-clockwise wheel (LIVE + MANUAL + Time/Zodiac/House outer ring modes), and 6 automated test suites integrated into Next.js (`/th/horary`, `/en/horary`).
- **Database Integrity Status:** **VALID (0 errors)**
- **Calculation Engine Status:** **PASS (0 core failures across all 4,173+ engine assertions)**
- **UI Integration Status:** CONDITIONAL PASS (HTTP/SSR passed; headless Chrome unavailable)
- **Overall QA Result:** **CONDITIONAL PASS**

---

## B. Test Results

| Test Group | Total Tests | Passed | Failed | Status |
|---|---:|---:|---:|---|
| Database Integrity | 10 | 10 | 0 | **PASS** |
| Time Boundaries (incl. 10 Golden) | 115 | 115 | 0 | **PASS** |
| Exhaustive Cell Tests (112×12) | 1,344 | 1,344 | 0 | **PASS** |
| Boundary Exhaustion (2×1,344) | 2,688 | 2,688 | 0 | **PASS** |
| Manual Mode | 7 | 7 | 0 | **PASS** |
| Ring Labels (Time/Zodiac/House) | 5 | 5 | 0 | **PASS** |
| LIVE Mode | 4 | 4 | 0 | **PASS** |
| UI Integration (HTTP/API) | 4 | 4 | 0 | **CONDITIONAL PASS (HTTP/SSR passed; headless Chrome unavailable)** |
| **TOTAL** | **4,177** | **4,177** | **0** | **CONDITIONAL PASS** |

---

## C. Failure Details

No failures were recorded in the executed test groups.

---

## D. Data Validation

- **Number of weekdays:** 7
- **Number of charts:** 112
- **Number of cells:** 1,344
- **Number of source time entries (validated against formula):** 1,344
- **Number of Ascendant records (0–11):** 112
- **Number of valid planetary identifiers (digits 0–9):** 1,120
- **Number of missing or invalid records:** 0

---

## E. Golden Test Results

| Input (Asia/Bangkok) | Expected | Actual | Result |
|---|---|---|---|
| Tue 2026-12-15 06:00:00 | `{"day":1,"period":"กลางคืน","yam":8,"k":11}` | `day=1, กลางคืน, yam=8, k=11, cell=6, asc=0, idx=31` | **PASS** |
| Tue 2026-12-15 06:00:01 | `{"day":2,"period":"กลางวัน","yam":1,"k":0,"chartIndex":32}` | `day=2, กลางวัน, yam=1, k=0, cell=11, asc=2, idx=32` | **PASS** |
| Tue 2026-12-15 06:07:30 | `{"activeCell":11,"asc":2,"k":0}` | `day=2, กลางวัน, yam=1, k=0, cell=11, asc=2, idx=32` | **PASS** |
| Tue 2026-12-15 06:07:31 | `{"activeCell":0,"asc":2,"k":1}` | `day=2, กลางวัน, yam=1, k=1, cell=0, asc=2, idx=32` | **PASS** |
| Tue 2026-12-15 07:30:00 | `{"period":"กลางวัน","yam":1,"k":11}` | `day=2, กลางวัน, yam=1, k=11, cell=10, asc=2, idx=32` | **PASS** |
| Tue 2026-12-15 07:30:01 | `{"period":"กลางวัน","yam":2,"k":0}` | `day=2, กลางวัน, yam=2, k=0, cell=1, asc=4, idx=33` | **PASS** |
| Tue 2026-12-15 18:00:00 | `{"period":"กลางวัน","yam":8,"k":11}` | `day=2, กลางวัน, yam=8, k=11, cell=2, asc=2, idx=39` | **PASS** |
| Tue 2026-12-15 18:00:01 | `{"period":"กลางคืน","yam":1,"k":0}` | `day=2, กลางคืน, yam=1, k=0, cell=0, asc=2, idx=40` | **PASS** |
| Tue 2026-12-15 00:00:00 | `{"day":1,"period":"กลางคืน","yam":4,"k":11}` | `day=1, กลางคืน, yam=4, k=11, cell=2, asc=11, idx=27` | **PASS** |
| Tue 2026-12-15 00:00:01 | `{"day":1,"period":"กลางคืน","yam":5,"k":0}` | `day=1, กลางคืน, yam=5, k=0, cell=10, asc=11, idx=28` | **PASS** |

---

## F. Build and Runtime

- **Build command:** `npm run build`
- **Test commands:** `node test-data-integrity.mjs`, `node test-time-boundaries.mjs`, `node test-engine.mjs`, `node test-manual-mode.mjs`, `node test-ring-labels.mjs`, `node test-report.mjs`, `npm test`
- **Build result:** PASS — Compiled successfully in 1528ms, 0 errors, 0 warnings, 49 routes + Proxy (Middleware)
- **Runtime result:** Next.js 16.5.3 (Turbopack) verified on Node.js v24.19.0; all `/th/horary`, `/en/horary`, and API routes serve with `200 OK`.
- **Browser compatibility:** Uses standard ES modules, SVG 1.1, CSS Grid/Flexbox, and `Intl.DateTimeFormat` with `timeZone: "Asia/Bangkok"`.
- **Mobile compatibility:** Responsive layout down to 390px viewport using scalable `viewBox` SVG wheel.
- **Remaining limitations:**
  1. Live automated visual rendering in Chrome/Playwright could not be executed because Chrome remote debugging (`DevToolsActivePort`) is unavailable in this environment.
  2. Individual planet positions in `ARMKANGHORA_HORATHAINU_DATA.json` were verified against structural rules and the 1,344 `sourceTimes` formula, not cross-checked page-by-page against the original 112-page PDF textbook (per Section 8 of the developer spec).
  3. The `06:00:01` astrological day boundary matches the original program convention; confirm with the brand owner before changing to `06:00:00`.

---

## G. Final Verdict

**CONDITIONAL PASS** — Core calculations, database integrity, exhaustive 1,344-cell checks, 2,688 boundary transitions, manual mode, ring labels, and all 10 golden test vectors passed with zero failures; live headless Chrome visual inspection remains unexecuted due to environment limitations.
