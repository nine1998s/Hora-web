# ARMKANGHORA — Vercel Build Dependency Fix Report

**Date:** 2026-12-18  
**Environment:** Node.js `v24.19.0`, npm `11.17.0`, Next.js `16.5.3` (Turbopack), `eslint-config-next@16.5.3`

---

## 1. Root Causes

1. **ESLint v10 Peer Dependency Conflict (`ERESOLVE`):**
   - `package.json` declared `"eslint": "^10"`, which resolved to `eslint@10.17.0`.
   - Although `eslint-config-next@16.5.3` declares `peer eslint: >=9.0.0`, three of its bundled plugins only declare peer support up to **ESLint 9**:
     - `eslint-plugin-import@2.32.0` → `^2 || ^3 || ^4 || ^5 || ^6 || ^7.2.0 || ^8 || ^9`
     - `eslint-plugin-jsx-a11y@6.10.2` → `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9`
     - `eslint-plugin-react@7.37.5` → `^3 || ^4 || ^5 || ^6 || ^7 || ^8 || ^9.7`
   - `eslint.config.mjs` imports `{ defineConfig, globalIgnores } from "eslint/config"`, which requires `eslint >= 9.22.0`.
   - Switching to `eslint@^9.39.5` satisfies `eslint/config`, `eslint-config-next@16.5.3`, all bundled plugins, `typescript-eslint@8.76.0`, and `eslint-plugin-react-hooks@7.1.1` without upgrading/downgrading Next.js and without `--force`, `--legacy-peer-deps`, or `overrides`.

2. **`npm warn Unknown env config "cache-dir"`:**
   - Verified via directory inspection and `git grep -i "cache[-_]dir"`: there is **no** `.npmrc`, **no** `vercel.json`, and **zero** references to `cache-dir` or `cache_dir` anywhere in this repository.
   - This warning originates from Vercel's build platform environment variable (`NPM_CONFIG_CACHE_DIR`) when executed under npm 11.x (where the recognized config key is `cache`, not `cache-dir`). It cannot be removed from repository source files unless manually set in Vercel Project Settings → Environment Variables.

---

## 2. Changed Dependencies

| Package | Section | Reason |
|---|---|---|
| `eslint` | `devDependencies` | Align with peer dependency range of `eslint-plugin-import`, `eslint-plugin-jsx-a11y`, and `eslint-plugin-react` bundled in `eslint-config-next@16.5.3` |

*(No other direct dependencies were modified. `next@16.5.3`, `eslint-config-next@16.5.3`, `react@19.3.1`, `three`, `gsap`, `framer-motion`, and `@supabase/*` remain unchanged. No `--force`, `--legacy-peer-deps`, or `overrides` were used.)*

---

## 3. Previous Versions

- `eslint`: `^10` (locked at `10.17.0`)
- `next`: `16.5.3`
- `eslint-config-next`: `16.5.3`
- `eslint-plugin-import`: `2.32.0` (transitive under `eslint-config-next`)

---

## 4. New Versions

- `eslint`: `^9.39.5` (locked at `9.39.5`)
- `next`: `16.5.3` (unchanged)
- `eslint-config-next`: `16.5.3` (unchanged)
- `package-lock.json`: cleanly regenerated via `Remove-Item package-lock.json; npm install` followed by `npm ci`

---

## 5. Files Modified

- `package.json` — updated `devDependencies.eslint` from `"^10"` to `"^9.39.5"`
- `package-lock.json` — regenerated clean dependency tree (`added 441 packages, audited 442 packages`)
- `BUILD_FIX_REPORT.md` — this report

---

## 6. `npm ci` Result

- **Command:** `npm ci`
- **Exit Code:** `0`
- **Result:** **PASS** — `added 441 packages, and audited 442 packages in 39s`
- **`ERESOLVE` Warnings:** **0** (eliminated)

---

## 7. Lint Result

- **Command:** `npx.cmd eslint -v && npm run lint`
- **Version:** `v9.39.5`
- **Exit Code:** `0`
- **Result:** **PASS** — 0 errors, 0 warnings

---

## 8. Production Build & Regression Test Result

- **Vitest (`npm test`):** **PASS** — 6/6 test files, **23/23 tests passed** (1.17s), including `tests/zodiac-3d.test.ts` (3/3), `tests/i18n.test.ts` (2/2), `tests/security.test.ts` (4/4), `tests/validation.test.ts` (3/3), `tests/astrology.test.ts` (4/4), and `src/modules/horary/tests/horary.test.ts` (7/7).
- **Horathainu 112-Chart Engine (`node --test test-data-integrity.mjs test-time-boundaries.mjs test-engine.mjs test-manual-mode.mjs test-ring-labels.mjs`):** **PASS** — **143/143 tests passed** (480.5ms), covering 1,344 chart-cell combinations, 2,688 boundary transitions, and 10 golden vectors.
- **Production Build (`npm run build`):** **PASS** — Next.js `16.5.3` (Turbopack), loaded `.env.local`, compiled in `1280ms`, TypeScript passed in `5.8s`, generated `49/49` static pages cleanly across all public, localized, booking, account, horary, astrologer, admin, and API routes.

---

## 9. Remaining Warnings

1. **`npm warn deprecated eslint@9.39.5: This version is no longer supported.`**  
   Expected and non-blocking. ESLint 9 reached EOL after ESLint 10's release, but `eslint-config-next@16.5.3` still bundles plugins (`eslint-plugin-import@2.32.0`, `eslint-plugin-jsx-a11y@6.10.2`, `eslint-plugin-react@7.37.5`) capped at ESLint `^9`. Once a newer `eslint-config-next` updates those plugins to support ESLint 10, `eslint` can be upgraded back cleanly.
2. **`npm warn Unknown env config "cache-dir"` (Vercel only):**  
   Non-blocking platform-injected warning from Vercel's build container under npm 11. Not caused by any file in this repo. Double-check Vercel Project Settings → Environment Variables to ensure `NPM_CONFIG_CACHE_DIR` is not manually defined.
3. **`npm warn allow-scripts esbuild@0.28.2` (npm 11.17 local notice):**  
   Informational npm 11 notice for `esbuild`'s `postinstall` script (used by Vitest/dev tooling).
4. **`npm audit` — 3 dev-only vulnerabilities (1 moderate, 2 critical):**  
   All three are strictly in `devDependencies` (`vitest@3.2.7`, `tinypool`, `@vitest/mocker`) and are not bundled into the production Next.js runtime. (`vitest@3` was kept due to peer compatibility with `@types/node@20`.) Upgrading `@types/node` and `vitest` is tracked as a separate maintenance task.

---

## 10. Final Deployment Readiness

**READY FOR VERCEL DEPLOYMENT.**  
All `ERESOLVE` peer dependency conflicts are resolved with zero workarounds, `npm ci` succeeds cleanly, linting passes with zero errors/warnings, all 166 automated tests (23 Vitest + 143 Horathainu) pass, and `next build` succeeds across all 49 routes.
