# ARMKANGHORA (โหรทายหนู) — PRD, Technical Architecture & Roadmap

## 1. Product Requirements Document (PRD)

### Vision
Transform **ARMKANGHORA (โหรทายหนู)** into a bilingual (Thai/English), privacy-first, modern Thai astrology digital business platform uniting a luxury editorial public storefront, self-service customer portal, timezone-aware booking engine, modular Thai astrology calculation architecture, dedicated astrologer workspace, and RBAC-protected admin dashboard.

### User Personas & Roles
| Role | Primary Goals | Access Scope |
|---|---|---|
| **Visitor** | Explore brand, services, Thai astrology education, articles; book a consultation | Public `/th/*`, `/en/*` |
| **Customer** | Manage birth profile, view booking status, access released reports, export/delete PDPA data | Own records only (`/[locale]/account/*`) |
| **Astrologer** | Review assigned consultations, run rule-based calculations, author & publish reports | Assigned bookings only (`/astrologer`) |
| **Editor** | Publish/edit bilingual articles & site copy | Content management (`/admin`) |
| **Admin / Super Admin** | Manage bookings, assign astrologers, manage users/roles, services, availability, reports & audit logs | Full platform (`/admin`) |

### Non-Functional & Compliance Requirements
- **Localization:** Locale-prefixed routes (`/th`, `/en`), Thai default, shared content & business logic.
- **Timezone:** `Asia/Bangkok` default; ISO `timestamptz` stored alongside local date/time.
- **Thai PDPA:** Explicit consent records, masked birth info in staff views, audit logging, self-service JSON data export, and account deletion request workflow.
- **Truthfulness:** Zero fabricated prices, testimonials, astrologer credentials, astronomical longitudes, or live payment/notification confirmations.
- **Hosting Independence:** Runs via Docker (`output: "standalone"`), Node/VPS, or Vercel.

---

## 2. Technical Architecture

```text
Browser (TH / EN)
  │
  ├── src/proxy.ts (Locale negotiation & redirects)
  │
  ▼
Next.js 16 App Router (TypeScript + Tailwind CSS v4 + Framer Motion)
  ├── Public Pages          (/[locale], /about, /services, /services/[slug], /astrology, /articles, /articles/[slug], /booking, /contact, /privacy)
  ├── Customer Portal       (/[locale]/account, /profile, /bookings, /history, /login)
  ├── Astrologer Workspace  (/astrologer)
  └── Admin Dashboard       (/admin, /admin/login)
  │
  ├── API Layer (Zod validation, Rate Limiter, CSRF Origin check, RBAC Auth)
  ├── Modular Astrology Engine (types → ephemeris → rules → interpretation)
  ├── Integration Adapters (PaymentProvider, EmailAdapter, LineAdapter — sandbox/mock by default)
  └── Repository Layer (src/lib/db.ts → Supabase PostgreSQL OR local JSON store)
```

---

## 3. 10-Phase Implementation Roadmap

1. **Phase 1 — Discovery:** Reference audit, visual direction synthesis, PRD & roadmap (`docs/`).
2. **Phase 2 — Foundation:** Next.js 16, TS, Tailwind v4, `th`/`en` i18n, Vitest, Docker setup.
3. **Phase 3 — Visual Design:** Nano Banana asset pipeline (12 bespoke assets + `manifest.json`), shared editorial components.
4. **Phase 4 — Public Website:** Bilingual Home, About, Services catalog & detail, Astrology showcase, Articles & detail, Contact, Privacy.
5. **Phase 5 — Customer System:** Registration/login, profile & birth info, booking tracker, consultation report history, PDPA export & deletion request.
6. **Phase 6 — Business System:** 8-status booking engine, availability rules, Astrologer workspace, Admin dashboard with RBAC.
7. **Phase 7 — Data & Security:** 23-table PostgreSQL schema (`002_full_platform_schema.sql`), RLS, rate limiting, CSRF check, audit logs.
8. **Phase 8 — Integrations:** Payment adapter (sandbox), Email & LINE adapters (mock/logged).
9. **Phase 9 — Quality Assurance:** Vitest unit tests, TypeScript, ESLint, production build, API E2E smoke tests (`docs/TEST_REPORT.md`).
10. **Phase 10 — Delivery:** README, `.env.example`, `DEPLOYMENT.md`, and outstanding configuration checklist.
