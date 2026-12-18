# ARMKANGHORA (โหรทายหนู) — Thai Astrology Web Application

A full-stack, production-oriented Thai astrology platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS v4**, **Framer Motion**, **Zod**, and **Supabase (PostgreSQL + RLS)** — featuring a transparent local JSON storage adapter for immediate local development and preview.

---

## Discovery Note & Content Honesty

The reference URL (`https://armkanghora.my.canva.site/armkanghora-horathainu-v2-3`) could not be inspected automatically because Chrome remote debugging (`DevToolsActivePort`) was unavailable and no indexed snapshot was returned by web search.

Accordingly, **zero factual brand details, prices, customer reviews, astrologer credentials, or contact handles were fabricated.** Unverified fields display clear pending-verification states and can be updated directly from the protected **Admin Dashboard (`/admin`)** or `.env.local`.

See `docs/DISCOVERY_AND_PLAN.md` for the full discovery report and visual reference synthesis.

---

## Project Structure

```text
├── docs/
│   └── DISCOVERY_AND_PLAN.md      # Brand discovery & architecture plan
├── public/images/                 # Original Nano Banana visual assets (no text in images)
│   ├── articles/
│   ├── astrology/
│   ├── backgrounds/
│   ├── hero/
│   └── services/
├── src/
│   ├── app/
│   │   ├── about/page.tsx         # Page 2: About, philosophy, profile, ethics
│   │   ├── admin/
│   │   │   ├── login/page.tsx     # Admin sign-in
│   │   │   └── page.tsx           # Page 7: Protected admin dashboard
│   │   ├── api/                   # Server-validated REST API routes
│   │   │   ├── admin/             # Session-protected CRUD endpoints
│   │   │   ├── auth/              # Login / logout (HTTP-only HMAC session cookie)
│   │   │   ├── availability/      # Public free slots only (zero PII)
│   │   │   ├── bookings/          # Public booking creation
│   │   │   ├── contact/           # Public contact form submission
│   │   │   └── services/          # Public active services
│   │   ├── booking/page.tsx       # Page 5: Guided 4-stage booking workflow
│   │   ├── contact/page.tsx       # Page 6: LINE, social, business info, contact form
│   │   ├── knowledge/
│   │   │   ├── page.tsx           # Page 4: Articles, search, filter, glossary
│   │   │   └── [slug]/page.tsx    # Article detail page with JSON-LD
│   │   ├── privacy/page.tsx       # Privacy & birth-data protection notice
│   │   ├── services/page.tsx      # Page 3: Service catalog & detail modal
│   │   ├── globals.css            # Design system tokens, motion, native dialog rules
│   │   ├── layout.tsx             # Fonts (Cormorant Garamond, IBM Plex & Noto Sans Thai) & SEO
│   │   ├── page.tsx               # Page 1: Home
│   │   ├── robots.ts              # Robots.txt (disallows /admin & /api/admin)
│   │   └── sitemap.ts             # Dynamic XML sitemap
│   ├── components/                # Modular UI, motion, booking, and admin components
│   ├── lib/
│   │   ├── auth.ts                # HMAC-SHA256 session cookie + bcrypt + Supabase Auth
│   │   ├── config.ts              # Brand constants, integration status, Thai formatters
│   │   ├── db.ts                  # Dual-mode repository (Supabase or local JSON)
│   │   ├── seed-data.ts           # Non-fabricated initial seed data & glossary
│   │   ├── supabase.ts            # Supabase server admin client
│   │   └── validation.ts          # Zod schemas
│   └── types/index.ts             # TypeScript domain models
├── supabase/
│   ├── migrations/001_initial_schema.sql  # 10 tables, indexes, triggers, strict RLS
│   └── seed.sql                           # Optional initial seed SQL
├── .env.example                   # Environment variable template
└── next.config.ts                 # Image optimization & security headers
```

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` from the template:**
   ```bash
   cp .env.example .env.local
   ```
   To access `/admin` in local mode without Supabase, set:
   ```env
   SESSION_SECRET=<at-least-32-random-chars>
   ADMIN_EMAIL=admin@armkanghora.local
   ADMIN_PASSWORD_HASH=<bcrypt-hash>
   ```
   Generate a bcrypt hash:
   ```bash
   node -e "console.log(require('bcryptjs').hashSync('your-strong-password', 10))"
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Production build check:**
   ```bash
   npm run build
   npm start
   ```

---

## Database Setup (Supabase / PostgreSQL)

1. Create a new Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` in the **Supabase SQL Editor**.
3. Optionally run `supabase/seed.sql` to populate the initial service templates, knowledge categories, and weekly availability.
4. Create an admin user in **Supabase Authentication → Users**, then insert a matching row into `public.users` with `role = 'super_admin'`.
5. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and a strong `SESSION_SECRET` to `.env.local` (or Vercel Environment Variables).

---

## Deployment (Vercel)

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in Vercel (framework: **Next.js**).
3. Configure all required environment variables from `.env.example` (`NEXT_PUBLIC_SITE_URL`, Supabase keys, `SESSION_SECRET`, and LINE/social URLs).
4. Deploy. **Note:** In production on Vercel (serverless/read-only filesystem), you **must** configure Supabase rather than relying on the local JSON fallback.

---

## Outstanding Configuration Checklist

- [ ] Replace the placeholder geometric monogram (`src/components/BrandMark.tsx`) with the official ARMKANGHORA logo image/SVG.
- [ ] Update verified service prices, durations, and descriptions in `/admin` → **จัดการบริการ**.
- [ ] Update the astrologer bio, credentials, and official profile copy in `/admin` → **เนื้อหาและรีวิว**.
- [ ] Add only verified, real customer testimonials in `/admin` → **เนื้อหาและรีวิว**.
- [ ] Set `NEXT_PUBLIC_LINE_ID`, `NEXT_PUBLIC_LINE_OA_URL`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, and social media URLs in `.env.local` / Vercel.
- [ ] Provision Supabase, run `001_initial_schema.sql`, and configure `SESSION_SECRET` before going live.
