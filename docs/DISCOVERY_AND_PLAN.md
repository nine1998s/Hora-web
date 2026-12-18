# ARMKANGHORA (โหรทายหนู) — Discovery & Architecture Plan

## 1. Discovery Status & Verified vs. Missing Information

### Reference URL Inspection
- **Target URL:** `https://armkanghora.my.canva.site/armkanghora-horathainu-v2-3`
- **Status:** **Inaccessible during automated discovery.** Chrome remote debugging (`DevToolsActivePort`) was unavailable in this environment, and public web search returned no indexed snapshot of the Canva page.
- **Policy Applied:** Zero factual brand details, service prices, customer testimonials, astrologer credentials, or contact IDs are fabricated. All unverified fields use explicit, honest, editable states (`รอการยืนยัน` / Pending verification) backed by the database schema and manageable from the Admin Dashboard (`/admin`).

### Uploaded Visual References Analyzed
1. **Dark Celestial Reference (`media_1797568391077_1270f64a.jpg`)**
   - Deep midnight navy backdrop, transparent-to-solid top navigation bar with active gold underline and gold primary CTA.
   - Left-aligned editorial serif headline + concise tag pill + champagne gold CTA button.
   - Right-aligned luminous 3D constellation/armillary sphere with subtle glowing arcs and flowing cosmic nebula waves.
   - Subtle horizontal zodiac-symbol strip anchoring the bottom edge of the hero.
2. **Warm Ivory Editorial Reference (`media_1797568407130_a927d79b.jpg`)**
   - Warm ivory background (`#F5F0E6`) with crisp, fine-line circular zodiac wheel and central radiant sun, flanked by crescent/full moon emblems and a symmetrical lunar-phase garland below.
   - Clean 2×2 bordered category navigation cards with subtle icons and editorial arrows.

### Confirmed Brand Identity
- **Brand (EN):** `ARMKANGHORA`
- **Brand (TH):** `โหรทายหนู`
- **Domain Context:** Thai astrology (โหราศาสตร์ไทย), horary/timely consultation tradition (*โหรทายหนู / ดวงยาม*), personal horoscope interpretation, self-understanding, and ethical personal development.

### Missing Information (To Be Filled via Admin Dashboard or `.env.local`)
| Item | Current Handling in App |
|---|---|
| Official brand logo image | Minimalist bespoke geometric crescent-and-star SVG monogram placeholder (clearly replaceable) |
| Astrologer bio, photo, & credentials | Structured profile section on `/about` with explicit pending-verification notice; editable in `/admin` |
| Exact service names, durations, & prices | 4 standard Thai astrology consultation templates; prices stored as nullable (`null` displays "รอการยืนยันอัตราค่าบริการ" / Contact for rate); editable in `/admin` |
| Verified customer testimonials | Section rendered with an honest empty state ("ยังไม่มีรีวิวที่ได้รับการยืนยัน") until real reviews are added via `/admin` |
| Official LINE OA ID/URL, phone, email, social handles | Read from environment variables / site settings; unconfigured links display "รอการเชื่อมต่อบัญชี" rather than fake handles |
| Business hours & official registration details | Editable site content record in `/admin` |
| Supabase project credentials | Full Supabase PostgreSQL schema + RLS migrations (`supabase/migrations/`) and `@supabase/supabase-js` repository layer ready; includes a **local file-backed JSON storage adapter** when Supabase env vars are unset so booking, contact, and admin CRUD work cleanly in local development with clear status badges |

---

## 2. Design System ("Modern Thai Astrology × Mystical Luxury × Editorial")

| Token | Hex | Role |
|---|---|---|
| `--color-navy` | `#10182C` | Primary dark background (Hero, Services, Footer, Booking) |
| `--color-deep-blue` | `#17233B` | Elevated dark surfaces, cards, secondary dark sections |
| `--color-gold` | `#D6B66C` | Primary accent, CTAs, active indicators, key borders |
| `--color-antique-gold` | `#B89554` | Secondary accent, ivory-surface ink accents, hover states |
| `--color-ivory` | `#F5F0E6` | Alternating light editorial background (Philosophy, Knowledge) |
| `--color-text-primary` | `#F8F5EF` | Primary text on dark surfaces (high contrast) |
| `--color-text-secondary` | `#B9B5AD` | Secondary text on dark surfaces |
| `--color-ink-dark` | `#10182C` | Primary text on warm ivory surfaces |
| `--color-ink-muted` | `#4A5264` | Secondary text on warm ivory surfaces |

**Typography (`next/font/google`):**
- **Display Latin:** `Cormorant Garamond` (weights 400, 500, 600, 700, italic)
- **Thai Headings:** `IBM Plex Sans Thai` (weights 400, 500, 600, 700)
- **Thai Body & UI:** `Noto Sans Thai` (weights 300, 400, 500, 600, 700)

---

## 3. Application Architecture (Next.js App Router + TypeScript)

### Public Routes
- `/` — Home (Hero, Zodiac Strip, Brand Intro on Ivory, Philosophy, Featured Services on Navy, Knowledge Preview on Ivory, Why Choose Us, Verified Testimonials Empty State, FAQ Accordion, Booking CTA, Footer)
- `/about` — Brand story, philosophy, Thai astrology approach, astrologer profile (pending verification), values & ethics
- `/services` — Complete service catalog with category filtering, search, detail drawer/modal, honest pricing, CTA to `/booking?service=<slug>`
- `/knowledge` — Thai astrology educational articles + glossary/terminology, category filter, live search
- `/knowledge/[slug]` — Full article detail page with semantic prose, reading time, related articles, structured JSON-LD
- `/booking` — 5-step guided functional booking workflow covering all 10 required actions (Service → Details & Birth Info w/ unknown-time toggle → Date & Available Time → Review → Confirmation with reference code)
- `/contact` — LINE integration block (pending/configured state), social links, business hours, validated contact form persisted via `/api/contact`
- `/privacy` — Brief privacy & birth-data protection notice

### Protected Admin Routes
- `/admin/login` — Email/password authentication (Supabase Auth when configured; signed HTTP-only HMAC session cookie against `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` or dev fallback `ADMIN_PASSWORD` in local mode)
- `/admin` — Protected dashboard with tabs/views for:
  1. Overview (KPIs, recent bookings, integration status)
  2. Bookings (filter by status, view full birth details securely, update status `pending` / `confirmed` / `completed` / `cancelled`, notes)
  3. Customers (derived from `customer_profiles`, private birth info masked until expanded, never exposed publicly)
  4. Services (create, edit, toggle active, set price & duration)
  5. Calendar / Availability (manage weekly slots & view scheduled bookings)
  6. Articles & Categories (create, edit, publish/draft educational articles)
  7. Testimonials & Site Content (add verified reviews, edit brand story/astrologer bio/FAQ/contact info)

### API Routes (Server-Validated with `zod`)
- `GET /api/services` (public active services)
- `GET /api/availability?date=YYYY-MM-DD&serviceId=...` (public free time slots only — zero customer PII)
- `POST /api/bookings` (public booking creation with validation, slot availability check, returns confirmation reference only)
- `POST /api/contact` (public contact form submission)
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST/PATCH/DELETE /api/admin/[resource]` (strictly protected by session verification — returns `401` if unauthenticated)

### Database Schema (`supabase/migrations/001_initial_schema.sql`)
Tables: `users`, `customer_profiles`, `services`, `bookings`, `availability`, `categories`, `articles`, `testimonials`, plus `site_settings` and `contact_messages` (for the contact form & CMS). Full foreign keys, indexes, check constraints, and strict PostgreSQL Row Level Security (RLS) so private customer & birth records are never publicly readable.
