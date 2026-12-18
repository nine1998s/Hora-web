# ARMKANGHORA — Observatory Final Motion QA Report

**Audit Date:** 2026-12-18  
**Target Commit:** `64d241c` (`feat(astrology): upgrade ThaiHoroscopeWheel to 9-layer Interactive Horoscope Observatory`)  
**Production URL:** https://horaweb.vercel.app/th/astrology  
**Overall Verdict:** **`CONDITIONAL PASS`** — All programmatic, mathematical, unit, build, and live Vercel deployment checks **PASSED**. Automated live browser visual/gesture/bounding-rect tests (and screenshots) were **BLOCKED** by missing Chrome `DevToolsActivePort` and are honestly marked `NOT EXECUTED` (never fabricated).

---

## Summary Table

| # | QA Area | Method Executed | Result | Notes |
|---|---|---|---|---|
| 1 | **Zoom Precision** | Exhaustive Node script against `wheel-math.ts` + `index.ts` | **PASS** *(with note)* | Houses **12/12**, Planets **12/12**, Ascendant **1/1** centered to `< 0.01px`. Outer Zodiac sectors are intentionally pan-clamped by `7.68px` (8 signs) / `70.90px` (4 cardinal signs) so the wheel bezel stays framed inside the `760×760` viewport. |
| 2 | **Interaction (Live Gestures)** | Attempted Chrome DevTools subagent | **NOT EXECUTED (BLOCKED)** | Mouse wheel, trackpad, drag-to-pan, touch pinch-to-zoom require a live browser. Unit tests cover rapid sequential focus & zoom clamping. |
| 3 | **Visual Readability & Screenshots** | Attempted Chrome DevTools subagent | **NOT EXECUTED (BLOCKED)** | No screenshots captured due to `DevToolsActivePort` ENOENT. Code review confirms 3-tier adaptive labels (`overview` / `medium` / `close`) and `[-90°, 90°]` upright tangential text rotation. |
| 4 | **Layout Stability (`getBoundingClientRect`)** | Attempted Chrome DevTools subagent | **NOT EXECUTED (BLOCKED)** | Exact pixel deltas require live DOM measurement. Structural review confirms fixed `lg:grid-cols-12` layout and fixed `min-h-[380px]` `WheelInspectorPanel` outside the `aspect-square` SVG stage. |
| 5 | **Calculation Integrity** | Exhaustive Node script + Vitest (2020-12-21 Great Conjunction, 12 planets) | **PASS** | `INTEGRITY_UNCHANGED: true` — zero mutation of planetary longitudes, signs, houses, or Ascendant before/after `spreadAngularItems` and all 37 focus camera computations. |
| 6 | **Performance (Chrome / Mobile / Safari)** | Attempted Chrome DevTools subagent | **NOT EXECUTED (BLOCKED)** | Live FPS & heap memory on Desktop Chrome, Mobile Chrome, and Mobile Safari could not be measured here (Windows host without Chrome remote debugging or iOS Safari). Code confirms imperative GSAP `setAttribute("transform", ...)` without per-frame React re-renders and `killTween()` cleanup on unmount/rapid clicks. |
| 7 | **Build & Automated Tests** | `npm run lint`, `npm test`, `npm run build` | **PASS** | ESLint `0` errors/warnings; Vitest **8/8 files, 40/40 tests passed**; `next build` compiled in `939ms`, TypeScript `3.0s`, **50/50 pages**. |
| 8 | **Deployment (`64d241c` on Vercel)** | Live HTTPS requests + JS chunk inspection | **PASS** | Confirmed commit `64d241c` is live on `https://horaweb.vercel.app`. |

---

## Detailed Evidence

### TEST 1 & TEST 5 — Exhaustive Zoom Precision & Calculation Integrity
Executed via `esbuild` bundle of `src/modules/thai-astrology/components/wheel-math.ts` and `src/modules/thai-astrology/index.ts` on 2020-12-21 18:20 Asia/Bangkok (`extended_12`):
- **Houses (12/12):** Centered within `≤ 0.01px` of `(380, 380)` at `2.05×`.
- **Planets (12/12):** Centered within `≤ 0.01px` of `(380, 380)` at `2.35×` (including Jupiter & Saturn separated by `spreadAngularItems` from `0.0005°` to `≥ 11.5°` visual gap).
- **Ascendant (1/1):** Centered within `≤ 0.01px` of `(380, 380)` at `2.35×`.
- **Zodiac Sectors (0/12 exact center due to intentional pan clamp):** At `1.95×`, `clampPan` enforces `maxOffset = 401px` (`((1.95 - 1) * 760) / 2 + 40`), while outer zodiac ring midpoint `242 * 1.95 = 471.9px`. Cardinal signs (Aries, Cancer, Libra, Capricorn) rest at `70.90px` from exact geometric center (`(380, 309.1)` for Aries) and the other 8 signs at `7.68px`, keeping the wheel bezel cleanly framed without exposing blank edge voids.
- **Calculation Integrity:** `snapBefore === snapAfter` → **`true`** (longitudes, sign indices, house numbers, Ascendant, and house cusps completely unchanged).

### TEST 7 — Build & Test Execution
- `npm run lint` → Exit `0` (0 errors, 0 warnings)
- `npm test` (`vitest run`) → Exit `0` (**8 passed / 8 files, 40 passed / 40 tests**, `1.27s`)
- `npm run build` (`next build` 16.5.3 Turbopack) → Exit `0` (compiled `939ms`, TypeScript `3.0s`, **50/50 static pages**)

### TEST 8 — Vercel Production Deployment Verification
- `GET https://horaweb.vercel.app/th` → `200` (`153,122` bytes, contains `celestial-canvas`)
- `GET https://horaweb.vercel.app/th/astrology` → `200` (`72,466` bytes)
- `GET https://horaweb.vercel.app/en/astrology` → `200` (`72,660` bytes, contains `Calculate Chart` & `astronomy-engine`)
- `GET https://horaweb.vercel.app/th/horary` → `200` (`72,559` bytes)
- Live immutable chunk `/_next/static/immutable/chunks/21xyw1pamfpbu.js` verified to contain:
  - `horoscope-observatory`
  - `ARMKANGHORA OBSERVATORY`
  - `observatory-camera`
  - `layer-9-focus-overlay`
- `POST https://horaweb.vercel.app/api/thai-astrology/calculate` (2000-03-20 07:35 UTC, Greenwich, Lahiri) → `200`, `ok: true`, `planets: 10`, `sun_trop: 359.99982°`, `sun_sid: 336.14375°`.

---

## Blocked Browser Checks & How to Unblock

The browser subagent (`Observatory Browser QA`) returned:
```text
Could not find DevToolsActivePort for chrome at
C:\Users\Vissarut_p\AppData\Local\Google\Chrome\User Data\DevToolsActivePort
Cause: ENOENT: no such file or directory
```
**To run live browser verification & capture screenshots:**
1. Open Google Chrome and navigate to `chrome://inspect/#remote-debugging` to enable remote debugging (or launch Chrome with `--remote-debugging-port=9222`).
2. Or inspect directly on https://horaweb.vercel.app/th/astrology (desktop Chrome + mobile Chrome/Safari): click **ผูกดวงชะตา**, verify overview/medium/close zoom labels, test wheel/drag/pinch zoom, click zodiac/planet/house/`ลั`, and confirm 0px layout shift and 0 console errors.

*(No changes were made to the Horathainu 112-chart engine, Thai Astrology Calculation Engine, or homepage.)*
