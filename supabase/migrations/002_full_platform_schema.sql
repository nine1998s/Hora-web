-- ============================================================================
-- ARMKANGHORA (โหรทายหนู) — Full Platform Normalized PostgreSQL Schema
-- Migration: 002_full_platform_schema.sql
-- Scope: 23 core domain tables + contact_messages + site_settings
-- Features: UUID PKs, soft deletion (deleted_at), Asia/Bangkok timestamptz,
--           transaction-safe booking RPC, strict RBAC Row Level Security.
-- Privacy: Zero payment card columns stored; birth data strictly protected.
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES (1:1 with auth.users in Supabase or standalone user table)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (position('@' in email) > 1),
  password_hash text, -- Optional when managed outside Supabase Auth
  full_name text not null check (char_length(trim(full_name)) >= 1),
  phone text,
  line_id text,
  preferred_locale text not null default 'th' check (preferred_locale in ('th', 'en')),
  avatar_url text,
  is_active boolean not null default true,
  deletion_requested_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_profiles_email on public.profiles (lower(email));
create index if not exists idx_profiles_deleted on public.profiles (deleted_at);
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. ROLES
-- ============================================================================
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name in ('super_admin', 'admin', 'editor', 'astrologer', 'customer')),
  description text,
  created_at timestamptz not null default timezone('utc', now())
);

insert into public.roles (name, description) values
  ('super_admin', 'Full platform control including security and roles'),
  ('admin', 'Operations, bookings, customers, services, reports'),
  ('editor', 'Bilingual articles, categories, and public content'),
  ('astrologer', 'Assigned consultations, calculations, and reports'),
  ('customer', 'Self-service portal for own profile, bookings, and reports')
on conflict (name) do nothing;

-- ============================================================================
-- 3. USER_ROLES
-- ============================================================================
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, role_id)
);

create index if not exists idx_user_roles_user on public.user_roles (user_id);

-- RBAC helper for RLS policies
create or replace function public.has_role(target_roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = auth.uid()
      and r.name = any(target_roles)
      and p.is_active = true
      and p.deleted_at is null
  );
$$;

-- ============================================================================
-- 4. CUSTOMERS
-- ============================================================================
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  line_id text,
  preferred_contact text not null default 'line' check (preferred_contact in ('line', 'email', 'phone')),
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_customers_user on public.customers (user_id);
create index if not exists idx_customers_email on public.customers (lower(email));
create trigger trg_customers_updated_at before update on public.customers
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 5. BIRTH_PROFILES (CONFIDENTIAL — PDPA protected)
-- ============================================================================
create table if not exists public.birth_profiles (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  label text not null default 'Primary',
  birth_date date not null,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birthplace text,
  birth_timezone text not null default 'Asia/Bangkok',
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  is_primary boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_birth_profiles_customer on public.birth_profiles (customer_id);
create trigger trg_birth_profiles_updated_at before update on public.birth_profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. ASTROLOGERS
-- ============================================================================
create table if not exists public.astrologers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  display_name_th text not null,
  display_name_en text not null,
  bio_th text,
  bio_en text,
  specialties jsonb not null default '[]'::jsonb,
  is_accepting_bookings boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_astrologers_updated_at before update on public.astrologers
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. SERVICES & 8. SERVICE_TRANSLATIONS
-- ============================================================================
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category text not null check (category in ('natal', 'horary', 'forecast', 'auspicious', 'other')),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  price_thb numeric(10, 2) check (price_thb is null or price_thb >= 0),
  requires_birthplace boolean not null default false,
  requires_birth_time boolean not null default true,
  image_url text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_services_active_v2 on public.services (is_active, deleted_at, sort_order);
create trigger trg_services_v2_updated_at before update on public.services
  for each row execute function public.set_updated_at();

create table if not exists public.service_translations (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  locale text not null check (locale in ('th', 'en')),
  name text not null,
  short_description text not null,
  description text not null,
  highlights jsonb not null default '[]'::jsonb,
  price_note text,
  seo_title text,
  seo_description text,
  unique (service_id, locale)
);

-- ============================================================================
-- 9. BOOKINGS & 10. BOOKING_STATUS_HISTORY
-- ============================================================================
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  birth_profile_id uuid references public.birth_profiles(id) on delete set null,
  service_id uuid not null references public.services(id) on delete restrict,
  astrologer_id uuid references public.astrologers(id) on delete set null,
  locale text not null default 'th' check (locale in ('th', 'en')),
  appointment_at timestamptz not null,
  appointment_date date not null,
  appointment_time time not null,
  duration_minutes integer not null default 60,
  timezone text not null default 'Asia/Bangkok',
  status text not null default 'pending' check (status in (
    'pending', 'awaiting_payment', 'confirmed', 'assigned',
    'in_progress', 'completed', 'cancelled', 'refunded'
  )),
  quoted_price_thb numeric(10, 2),
  birth_date date not null,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birthplace text,
  consultation_topic text,
  customer_notes text,
  internal_notes text,
  reschedule_count integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_bookings_v2_customer on public.bookings (customer_id);
create index if not exists idx_bookings_v2_astrologer on public.bookings (astrologer_id);
create index if not exists idx_bookings_v2_status on public.bookings (status);
create index if not exists idx_bookings_v2_appt on public.bookings (appointment_at);

-- Double-booking prevention for active slots
create unique index if not exists idx_bookings_v2_unique_slot
  on public.bookings (appointment_date, appointment_time)
  where deleted_at is null and status in ('pending', 'awaiting_payment', 'confirmed', 'assigned', 'in_progress');

create trigger trg_bookings_v2_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

create table if not exists public.booking_status_history (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_bsh_booking on public.booking_status_history (booking_id, created_at desc);

-- ============================================================================
-- 11. AVAILABILITY
-- ============================================================================
create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  astrologer_id uuid references public.astrologers(id) on delete cascade,
  day_of_week integer check (day_of_week is null or (day_of_week >= 0 and day_of_week <= 6)),
  specific_date date,
  start_time time not null,
  end_time time not null check (end_time > start_time),
  slot_interval_minutes integer not null default 60,
  is_available boolean not null default true,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 12. PAYMENTS & 13. PAYMENT_EVENTS (NO CARD DATA STORED)
-- ============================================================================
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  provider text not null, -- e.g., 'sandbox', 'stripe', 'omise'
  provider_mode text not null default 'sandbox' check (provider_mode in ('sandbox', 'live')),
  provider_checkout_id text unique,
  amount_thb numeric(10, 2) not null check (amount_thb >= 0),
  currency text not null default 'THB',
  status text not null default 'pending' check (status in ('pending', 'requires_action', 'paid', 'failed', 'cancelled', 'refunded')),
  checkout_url text,
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_payments_booking on public.payments (booking_id);
create trigger trg_payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  provider_event_id text,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  verified boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 14. CONSULTATIONS, 15. ASTROLOGY_CALCULATIONS, 16. CONSULTATION_REPORTS
-- ============================================================================
create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  astrologer_id uuid references public.astrologers(id) on delete set null,
  started_at timestamptz,
  completed_at timestamptz,
  private_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_consultations_updated_at before update on public.consultations
  for each row execute function public.set_updated_at();

create table if not exists public.astrology_calculations (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid references public.consultations(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  engine_version text not null,
  method text not null,
  inputs jsonb not null,
  ephemeris_status text not null,
  result jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.consultation_reports (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  astrologer_id uuid references public.astrologers(id) on delete set null,
  title text not null,
  summary text not null,
  interpretation text not null,
  recommendations text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reports_customer on public.consultation_reports (customer_id, status);
create trigger trg_reports_updated_at before update on public.consultation_reports
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 17. ARTICLES, 18. ARTICLE_TRANSLATIONS, 19. CATEGORIES, 20. TESTIMONIALS
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_th text not null,
  name_en text not null,
  description_th text,
  description_en text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  cover_image_url text,
  reading_time_minutes integer not null default 5,
  author_name text not null default 'ARMKANGHORA (โหรทายหนู)',
  is_published boolean not null default false,
  published_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_articles_v2_updated_at before update on public.articles
  for each row execute function public.set_updated_at();

create table if not exists public.article_translations (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  locale text not null check (locale in ('th', 'en')),
  title text not null,
  excerpt text not null,
  content text not null,
  seo_title text,
  seo_description text,
  unique (article_id, locale)
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_display_name text not null,
  service_name_th text,
  service_name_en text,
  quote_th text not null,
  quote_en text,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  is_verified boolean not null default false,
  is_published boolean not null default false,
  recorded_at date,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 21. NOTIFICATIONS, 22. CONSENT_RECORDS, 23. AUDIT_LOGS
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_user_id uuid references public.profiles(id) on delete set null,
  recipient_address text not null,
  channel text not null check (channel in ('email', 'line', 'in_app')),
  template_key text not null,
  locale text not null default 'th' check (locale in ('th', 'en')),
  subject text,
  body text not null,
  mode text not null default 'mock' check (mode in ('mock', 'live')),
  status text not null default 'mock_logged' check (status in ('queued', 'sent', 'failed', 'mock_logged')),
  provider_message_id text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  purpose text not null, -- e.g., 'birth_data_consultation', 'account_privacy_policy'
  policy_version text not null default '1.0',
  granted boolean not null default true,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

-- ============================================================================
-- SUPPORTING TABLES: CONTACT_MESSAGES & SITE_SETTINGS
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  subject text not null,
  message text not null,
  status text not null default 'unread' check (status in ('unread', 'read', 'replied', 'archived')),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- TRANSACTION-SAFE BOOKING RPC
-- ============================================================================
create or replace function public.create_booking_safe(
  p_reference_code text,
  p_customer_id uuid,
  p_service_id uuid,
  p_appointment_at timestamptz,
  p_appointment_date date,
  p_appointment_time time,
  p_duration_minutes integer,
  p_locale text,
  p_birth_date date,
  p_birth_time time,
  p_birth_time_unknown boolean,
  p_birthplace text,
  p_topic text,
  p_notes text
)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_booking_id uuid;
begin
  -- Advisory lock scoped to appointment slot timestamp inside transaction
  perform pg_advisory_xact_lock(hashtext(p_appointment_date::text || 'T' || p_appointment_time::text));

  if exists (
    select 1 from public.bookings
    where appointment_date = p_appointment_date
      and appointment_time = p_appointment_time
      and deleted_at is null
      and status in ('pending', 'awaiting_payment', 'confirmed', 'assigned', 'in_progress')
  ) then
    raise exception 'SLOT_ALREADY_BOOKED';
  end if;

  insert into public.bookings (
    reference_code, customer_id, service_id, appointment_at, appointment_date,
    appointment_time, duration_minutes, locale, status, birth_date, birth_time,
    birth_time_unknown, birthplace, consultation_topic, customer_notes
  ) values (
    p_reference_code, p_customer_id, p_service_id, p_appointment_at, p_appointment_date,
    p_appointment_time, p_duration_minutes, p_locale, 'pending', p_birth_date, p_birth_time,
    p_birth_time_unknown, p_birthplace, p_topic, p_notes
  ) returning id into v_booking_id;

  insert into public.booking_status_history (booking_id, from_status, to_status, note)
  values (v_booking_id, null, 'pending', 'Booking submitted');

  return v_booking_id;
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles','roles','user_roles','customers','birth_profiles','astrologers',
    'services','service_translations','bookings','booking_status_history',
    'availability','payments','payment_events','consultations',
    'astrology_calculations','consultation_reports','categories','articles',
    'article_translations','testimonials','notifications','consent_records',
    'audit_logs','contact_messages','site_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- Profiles: own or admin
create policy "profiles_own_select" on public.profiles for select using (id = auth.uid() or public.has_role(array['admin','super_admin']));
create policy "profiles_own_update" on public.profiles for update using (id = auth.uid() or public.has_role(array['admin','super_admin']));

-- Customers & birth profiles: strictly own, assigned astrologer, or admin
create policy "customers_access" on public.customers for all
  using (user_id = auth.uid() or public.has_role(array['admin','super_admin']))
  with check (user_id = auth.uid() or public.has_role(array['admin','super_admin']));

create policy "birth_profiles_access" on public.birth_profiles for all
  using (
    exists (select 1 from public.customers c where c.id = customer_id and c.user_id = auth.uid())
    or public.has_role(array['admin','super_admin'])
  )
  with check (
    exists (select 1 from public.customers c where c.id = customer_id and c.user_id = auth.uid())
    or public.has_role(array['admin','super_admin'])
  );

-- Bookings: customer sees own, astrologer sees assigned, admin sees all
create policy "bookings_select" on public.bookings for select using (
  exists (select 1 from public.customers c where c.id = customer_id and c.user_id = auth.uid())
  or exists (select 1 from public.astrologers a where a.id = astrologer_id and a.user_id = auth.uid())
  or public.has_role(array['admin','super_admin'])
);
create policy "bookings_admin_write" on public.bookings for all
  using (public.has_role(array['admin','super_admin']))
  with check (public.has_role(array['admin','super_admin']));

-- Consultation reports: customer sees own PUBLISHED only; astrologer sees assigned; admin sees all
create policy "reports_select" on public.consultation_reports for select using (
  (status = 'published' and exists (select 1 from public.customers c where c.id = customer_id and c.user_id = auth.uid()))
  or exists (select 1 from public.astrologers a where a.id = astrologer_id and a.user_id = auth.uid())
  or public.has_role(array['admin','super_admin'])
);
create policy "reports_staff_write" on public.consultation_reports for all
  using (public.has_role(array['astrologer','admin','super_admin']))
  with check (public.has_role(array['astrologer','admin','super_admin']));

-- Public catalogs (active/published only)
create policy "services_public_read" on public.services for select using (is_active = true and deleted_at is null);
create policy "service_translations_public_read" on public.service_translations for select using (true);
create policy "categories_public_read" on public.categories for select using (true);
create policy "articles_public_read" on public.articles for select using (is_published = true and deleted_at is null);
create policy "article_translations_public_read" on public.article_translations for select using (true);
create policy "testimonials_public_read" on public.testimonials for select using (is_verified = true and is_published = true);
create policy "availability_public_read" on public.availability for select using (true);
create policy "site_settings_public_read" on public.site_settings for select using (true);

-- Staff management for public catalog
create policy "catalog_admin_write" on public.services for all using (public.has_role(array['admin','super_admin'])) with check (public.has_role(array['admin','super_admin']));
create policy "articles_editor_write" on public.articles for all using (public.has_role(array['editor','admin','super_admin'])) with check (public.has_role(array['editor','admin','super_admin']));

-- Audit logs, roles, user_roles, payments, notifications, contact_messages: admin only (server uses service role)
create policy "audit_admin_only" on public.audit_logs for all using (public.has_role(array['admin','super_admin']));
create policy "roles_admin_only" on public.roles for all using (public.has_role(array['admin','super_admin']));
create policy "user_roles_admin_only" on public.user_roles for all using (public.has_role(array['admin','super_admin']));
