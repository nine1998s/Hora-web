# ARMKANGHORA — Interactive Horoscope Observatory QA Report

**Date:** 2026-12-18  
**Component:** `src/modules/thai-astrology/components/ThaiHoroscopeWheel.tsx`  
**Design Reference:** Uploaded ARMKANGHORA Thai Astrological Observatory 16:9 concept (Midnight Navy `#10182C`, Deep Space Blue `#17233B`, Champagne Gold `#D6B66C`, Antique Gold `#B89554`, Warm Ivory `#F5F0E6`, Celestial Blue `#7CC4FA`)

---

## 1. Components Modified & Created

- `src/modules/thai-astrology/components/wheel-math.ts` *(new)* — Pure geometry (`lonToRad`, `polar`, `describeSectorPath`, `tangentialTextRotation`), bounded zoom/pan math (`clampZoom`, `clampPan`, `computeFocusCamera`), adaptive detail level (`overview` / `medium` / `close`), and non-mutating angular collision avoidance (`spreadAngularItems`).
- `src/modules/thai-astrology/components/useWheelZoom.ts` *(new)* — Imperative GSAP camera zoom/pan hook updating `<g id="observatory-camera">` directly via `setAttribute("transform", ...)` with zero per-frame React re-renders; supports wheel/trackpad zoom, pointer drag-to-pan, 2-finger touch pinch-to-zoom, persistent reset, rapid-click tween killing, and `prefers-reduced-motion`.
- `src/modules/thai-astrology/components/WheelInspectorPanel.tsx` *(new)* — Fixed contextual telemetry & selection inspector (Overview telemetry, Planet focus + aspects, Zodiac focus + occupants, House focus + ruler, Ascendant focus) causing **0px layout shift**.
- `src/modules/thai-astrology/components/ThaiHoroscopeWheel.tsx` *(upgraded)* — 9-layer interactive SVG Observatory matching the traditional Thai wheel (Aries centered at 12 o'clock, counter-clockwise) with zero fabricated coordinates:
  1. `layer-1-atmosphere` — Deep navy radial backdrop, deterministic starfield, faint astrolabe rings
  2. `layer-2-degree-scale` — Double-beveled champagne-gold bezel, 0–360° ticks & `0°–330°` markers
  3. `layer-3-zodiac-ring` — 12 clickable Thai + English zodiac sectors with glow & optional constellation dots
  4. `layer-4-nakshatra-ring` — 27 Nakshatras (1–27, Thai names) + adaptive 108-Pada & ฤกษ์ subdivisions
  5. `layer-5-house-ring` — 12 clickable Thai houses (`ตนุ`–`วินาศ`) + optional Bhava cusp dashed lines
  6. `layer-6-planets` — Clickable natal planet medallions with true longitude tick pointers, retrograde `พ` dot, adaptive degree labels, and optional celestial-blue transit markers
  7. `layer-7-aspects` — Luminous aspect chords (dimming unrelated chords on planet focus)
  8. `layer-8-ascendant-hub` — Ascendant `ลั` marker + multi-ringed central astrolabe hub with subtle `90s` CSS gear rotation (disabled under `prefers-reduced-motion`)
  9. `layer-9-focus-overlay` — Glowing radial wedge highlight for selected zodiac/house
- `src/modules/thai-astrology/components/ThaiAstrologyStudio.tsx` *(updated)* — Passes `aspects={result.techniques.aspects}` into `ThaiHoroscopeWheel`.
- `tests/horoscope-wheel.test.ts` *(new)* — 6 test blocks covering all 12 required verification areas.

---

## 2. Zoom Features & Animation Timing

| Action | Range / Target Scale | Duration | Easing |
|---|---|---|---|
| Zoom In / Zoom Out | `1.0×` – `3.6×` (`1.38×` step) | `720ms` | `power2.out` |
| Reset View / Fit to Screen | `1.0×` `(0, 0)` | `850ms` | `power3.inOut` |
| Focus Selected Planet / Ascendant | `2.35×` | `900ms` | `power3.inOut` |
| Focus Selected House | `2.05×` | `950ms` | `power3.inOut` |
| Focus Selected Zodiac Sector | `1.95×` | `1050ms` | `power3.inOut` |
| Reduced Motion (`prefers-reduced-motion`) | Instant snap | `0ms` | None |

---

## 3. Adaptive Label Hierarchy

- **Overview (`100%–134%`):** Degree bezel, 12 zodiac Thai/English names, 27 Nakshatra numbers + names, 12 house names, planet medallions, Ascendant, aspect chords.
- **Medium (`135%–209%`):** Adds Nakshatra ฤกษ์ names, 108 Pada division hairlines, and compact planet degree/arcmin labels.
- **Close (`210%–360%`):** Adds individual `1 | 2 | 3 | 4` Pada numerals and larger planetary degree annotations.

---

## 4. Performance & Data Integrity

- Imperative SVG `<g>` transform updates via GSAP `onUpdate` avoid React reconciliation during 60 FPS animations; React state updates only on detail-level threshold crossings or `≥ 2%` zoom changes.
- Underlying `natal.planets` and `natal.ascendant` longitudes are **never mutated** by `spreadAngularItems` or zoom transforms (verified by automated test on the 2020-12-21 Great Conjunction `0.0005°` separation).
- Existing calculation engine (`src/modules/thai-astrology/*.ts`), API contracts, and Horathainu 112-chart engine remain untouched.

---

## 5. Verification & Mobile Status

- **TypeScript (`npx.cmd tsc --noEmit`):** PASS (0 errors)
- **ESLint (`npm run lint`):** PASS (0 errors, 0 warnings)
- **Vitest (`npm test`):** PASS — 8/8 files, **40/40 tests passed** (including `tests/horoscope-wheel.test.ts` 6/6)
- **Next.js Production Build (`npm run build`):** PASS
- **Mobile & Live Browser Visual Audit:** `UNVERIFIED` in automated Chrome (`DevToolsActivePort` unavailable in this environment). Responsive layout uses stacked grid (`lg:grid-cols-12`), `touch-none` SVG canvas with 2-finger pinch-to-zoom and drag-to-pan, and fixed `min-h-[380px]` inspector panel — ready for direct visual inspection at `/th/astrology` and `/en/astrology`.
