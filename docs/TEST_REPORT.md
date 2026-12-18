# ARMKANGHORA (โหรทายหนู) — Test & Verification Report

**Date:** 2026-12-18  
**Runtime:** Node.js v24.19.0, npm 11.17.0, Next.js 16.5.3 (Turbopack), Vitest 3.2.7  

---

## 1. Unit Tests (`npm test` / Vitest)
| Test File | Tests | Result | Notes |
|---|---:|---|---|
| `tests/astrology.test.ts` | 4 | **PASS** | Thaksa 8-position cycle, Wednesday day vs. night (Rahu 8), Yamm Atthakala period 1 & unknown-time handling, unconfigured ephemeris returns empty positions (no fabrication) |
| `tests/i18n.test.ts` | 2 | **PASS** | Default `th` locale resolution, path helpers, locale swap, `th`/`en` dictionary key parity |
| `tests/security.test.ts` | 4 | **PASS** | HMAC session token sign/verify, tampered token rejection, expired token rejection, RBAC role checks, sliding-window rate limiter |
| `tests/validation.test.ts` | 3 | **PASS** | All 8 booking statuses, booking with unknown birth time, registration password length & consent validation |
| **Total** | **13** | **PASS (13/13)** | Duration: 837ms |

---

## 2. Static Analysis & Production Build
- **`npx next typegen`:** PASS
- **`npx tsc --noEmit`:** PASS (0 errors)
- **`npm run lint` (ESLint):** PASS (0 errors)
- **`npm run build` (Next.js 16 Turbopack, `output: "standalone"`):** PASS (0 errors, 0 warnings, 45 static/dynamic routes + `ƒ Proxy (Middleware)` compiled cleanly)

---

## 3. End-to-End API, Routing, RBAC & Privacy Smoke Test
Executed against a live production server (`next start -p 3098`) with temporary inline env vars (`SESSION_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`). Temporary `data/local-db.json` was removed afterward.

| Check | Result | Observed Output |
|---|---|---|
| Proxy redirect `/` | **PASS** | `307 /th` |
| Legacy redirect `/knowledge` | **PASS** | `307 /th/articles` |
| 15 bilingual public pages + `sitemap.xml` + `robots.txt` | **PASS** | `15/15` returned `200 OK` |
| Customer A registration (`POST /api/auth/register`) | **PASS** | `201 Created` |
| Customer B registration (`POST /api/auth/register`) | **PASS** | `201 Created` |
| Customer A booking creation (`POST /api/bookings`) | **PASS** | `201 Created` (`AKH-261218-113D`, `notif_mode=mock`) |
| Double-booking same slot by Customer B | **PASS** | `409 Conflict` |
| Cross-customer & RBAC isolation (Customer B) | **PASS** | `bookings=0`, `/api/admin/overview` → `401`, `/api/astrologer/bookings` → `401` |
| Admin login (`POST /api/auth/login`) | **PASS** | `200 OK` |
| Admin assign astrologer (`PATCH /api/admin/bookings/[id]`) | **PASS** | `200 OK` |
| Astrology calculation (`POST /api/astrology/calculate`) | **PASS** | `200 OK` (`ephemeris=ephemeris_not_configured`) |
| Publish consultation report (`POST /api/astrologer/reports`) | **PASS** | `200 OK` |
| Customer A reads published report & status | **PASS** | `status=completed`, `reports=1` |
| Customer A PDPA JSON export (`GET /api/account/export`) | **PASS** | `200 OK`, `Content-Disposition: attachment` |
| Payment webhook without signature (`POST /api/payments/webhook`) | **PASS** | `400 Bad Request` |

---

## 4. Tests Not Executed (Environment / Credential Limitations)
- **Live Browser / Visual Responsive Checks (1440px & 390px, Playwright/Chrome):** Not executed because Chrome remote debugging (`DevToolsActivePort`) was unavailable in this environment.
- **Reference Website Crawl:** `https://armkanghora.my.canva.site/armkanghora-horathainu-v2-3` could not be inspected for the same reason (and had no indexed web snapshot).
- **Live External Providers:** Supabase PostgreSQL/RLS, live Stripe/Omise checkout, and live Resend email delivery were not executed because production credentials are not configured in `.env.local`. All sandbox/mock adapters are explicitly labeled `sandbox` / `mock` in API responses and the Admin Dashboard.
