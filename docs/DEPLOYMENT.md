# Deployment Guide (Provider-Neutral)

ARMKANGHORA is intentionally **not locked to any single hosting provider**. It supports Docker (any cloud/VPS), Node.js servers, and Vercel.

## Required Production Environment Variables
Copy `.env.example` and configure:
- `NEXT_PUBLIC_SITE_URL` — Canonical HTTPS URL (e.g., `https://armkanghora.com`)
- `SESSION_SECRET` — Cryptographically random string (≥ 32 chars)
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH` (if using standalone auth instead of Supabase Auth)
- Optional integrations: `NEXT_PUBLIC_LINE_ID`, `NEXT_PUBLIC_LINE_OA_URL`, `PAYMENT_PROVIDER`, `PAYMENT_SECRET_KEY`, `EMAIL_PROVIDER`, `RESEND_API_KEY` / SMTP settings.

> **Important:** Do **not** rely on the local JSON file store (`data/local-db.json`) in multi-instance or serverless production environments. Provision PostgreSQL/Supabase and run `supabase/migrations/002_full_platform_schema.sql`.

---

## Option A — Docker (Recommended for VPS / Cloud Run / Fly.io / ECS)
```bash
docker build -t armkanghora-web .
docker run -d --name armkanghora \
  -p 3000:3000 \
  --env-file .env.local \
  armkanghora-web
```

## Option B — Vercel
1. Import the Git repository in Vercel.
2. Framework preset: **Next.js**.
3. Add all environment variables in Project Settings.
4. Deploy.

## Option C — Self-Hosted Node.js (PM2 / systemd)
```bash
npm ci
npm run build
NODE_ENV=production PORT=3000 npm start
```
Put Nginx or Caddy in front with HTTPS (Let's Encrypt) so `Secure` session cookies and HTTP/2 are enforced.

## Database Migration (Supabase / PostgreSQL)
1. Open the Supabase SQL Editor (or `psql`).
2. Execute `supabase/migrations/002_full_platform_schema.sql`.
3. Create your first admin account in Supabase Auth (or `profiles` table) and grant `super_admin` in `user_roles`.
