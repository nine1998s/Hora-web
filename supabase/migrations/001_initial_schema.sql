-- ============================================================================
-- ARMKANGHORA (โหรทายหนู) — Initial PostgreSQL / Supabase Schema
-- Migration: 001_initial_schema.sql
-- Security: Strict Row Level Security (RLS) protecting customer birth data
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper function: auto-update updated_at column
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- Helper function: check whether current authenticated user is an active admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role in ('admin', 'super_admin')
      and u.is_active = true
  );
$$;

-- ============================================================================
-- 1. USERS (Administrative & staff accounts linked to auth.users when using Supabase)
-- ============================================================================
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (position('@' in email) > 1),
  full_name text not null check (char_length(trim(full_name)) >= 1),
  role text not null default 'admin' check (role in ('admin', 'super_admin', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. CUSTOMER PROFILES (PRIVATE — contains sensitive personal & birth data)
-- ============================================================================
create table if not exists public.customer_profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 1),
  email text not null check (position('@' in email) > 1),
  phone text,
  line_id text,
  birth_date date,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birthplace text,
  preferred_contact text not null default 'line' check (preferred_contact in ('line', 'email', 'phone')),
  consent_accepted_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_customer_profiles_email on public.customer_profiles (lower(email));
create index if not exists idx_customer_profiles_created_at on public.customer_profiles (created_at desc);

create trigger trg_customer_profiles_updated_at
  before update on public.customer_profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 3. SERVICES (Public catalog when is_active = true)
-- ============================================================================
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_th text not null,
  name_en text not null,
  category text not null check (category in ('natal', 'horary', 'forecast', 'auspicious', 'other')),
  short_description text not null,
  description text not null,
  highlights jsonb not null default '[]'::jsonb,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  price_thb numeric(10, 2) check (price_thb is null or price_thb >= 0),
  price_note text default 'รอการยืนยันอัตราค่าบริการ',
  requires_birthplace boolean not null default false,
  requires_birth_time boolean not null default true,
  image_url text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_services_active_sort on public.services (is_active, sort_order);

create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. AVAILABILITY (Weekly schedule & blocked dates)
-- ============================================================================
create table if not exists public.availability (
  id uuid primary key default gen_random_uuid(),
  day_of_week integer check (day_of_week is null or (day_of_week >= 0 and day_of_week <= 6)), -- 0=Sun..6=Sat
  specific_date date,
  start_time time not null,
  end_time time not null check (end_time > start_time),
  slot_interval_minutes integer not null default 60 check (slot_interval_minutes >= 15),
  is_available boolean not null default true,
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  constraint chk_availability_day_or_date check (
    (day_of_week is not null and specific_date is null)
    or (day_of_week is null and specific_date is not null)
  )
);

create index if not exists idx_availability_day on public.availability (day_of_week);
create index if not exists idx_availability_date on public.availability (specific_date);

-- ============================================================================
-- 5. BOOKINGS (PRIVATE — linked to customer_profiles and services)
-- ============================================================================
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  customer_id uuid not null references public.customer_profiles(id) on delete restrict,
  service_id uuid not null references public.services(id) on delete restrict,
  appointment_date date not null,
  appointment_time time not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  birth_date date not null,
  birth_time time,
  birth_time_unknown boolean not null default false,
  birthplace text,
  consultation_topic text,
  customer_notes text,
  admin_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_bookings_date_time on public.bookings (appointment_date, appointment_time);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_customer on public.bookings (customer_id);

-- Prevent double-booking of active (non-cancelled) slots
create unique index if not exists idx_bookings_unique_active_slot
  on public.bookings (appointment_date, appointment_time)
  where status in ('pending', 'confirmed');

create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. CATEGORIES (Knowledge categories)
-- ============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_th text not null,
  name_en text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- ============================================================================
-- 7. ARTICLES (Thai astrology educational content)
-- ============================================================================
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  excerpt text not null,
  content text not null,
  cover_image_url text,
  reading_time_minutes integer not null default 5 check (reading_time_minutes > 0),
  author_name text not null default 'ARMKANGHORA (โหรทายหนู)',
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_articles_published on public.articles (is_published, published_at desc);
create index if not exists idx_articles_category on public.articles (category_id);

create trigger trg_articles_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. TESTIMONIALS (Only verified reviews approved by admin)
-- ============================================================================
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  client_display_name text not null,
  service_name text,
  quote text not null,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  is_verified boolean not null default false,
  is_published boolean not null default false,
  recorded_at date,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_testimonials_public on public.testimonials (is_verified, is_published);

-- ============================================================================
-- 9. CONTACT MESSAGES (PRIVATE)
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

-- ============================================================================
-- 10. SITE SETTINGS (Basic CMS content)
-- ============================================================================
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- SAFE PUBLIC RPC: Read booked slot times ONLY (zero PII exposed)
-- ============================================================================
create or replace function public.get_booked_times(target_date date)
returns table (appointment_time time)
language sql
stable
security definer
set search_path = public
as $$
  select b.appointment_time
  from public.bookings b
  where b.appointment_date = target_date
    and b.status in ('pending', 'confirmed');
$$;

grant execute on function public.get_booked_times(date) to anon, authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.users enable row level security;
alter table public.customer_profiles enable row level security;
alter table public.services enable row level security;
alter table public.availability enable row level security;
alter table public.bookings enable row level security;
alter table public.categories enable row level security;
alter table public.articles enable row level security;
alter table public.testimonials enable row level security;
alter table public.contact_messages enable row level security;
alter table public.site_settings enable row level security;

-- Users: admin only
create policy "Admins manage users" on public.users
  for all using (public.is_admin()) with check (public.is_admin());

-- Customer profiles: strictly admin read/write; public inserts go through server API (service role)
create policy "Admins manage customer_profiles" on public.customer_profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Bookings: strictly admin read/write; public booking creation uses server API (service role)
create policy "Admins manage bookings" on public.bookings
  for all using (public.is_admin()) with check (public.is_admin());

-- Services: public read active only, admin full access
create policy "Public read active services" on public.services
  for select using (is_active = true);
create policy "Admins manage services" on public.services
  for all using (public.is_admin()) with check (public.is_admin());

-- Availability: public read schedule rules, admin full access
create policy "Public read availability" on public.availability
  for select using (true);
create policy "Admins manage availability" on public.availability
  for all using (public.is_admin()) with check (public.is_admin());

-- Categories: public read, admin full access
create policy "Public read categories" on public.categories
  for select using (true);
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Articles: public read published only, admin full access
create policy "Public read published articles" on public.articles
  for select using (is_published = true);
create policy "Admins manage articles" on public.articles
  for all using (public.is_admin()) with check (public.is_admin());

-- Testimonials: public read verified & published only, admin full access
create policy "Public read verified testimonials" on public.testimonials
  for select using (is_verified = true and is_published = true);
create policy "Admins manage testimonials" on public.testimonials
  for all using (public.is_admin()) with check (public.is_admin());

-- Contact messages: admin only (public inserts via server API with service role)
create policy "Admins manage contact_messages" on public.contact_messages
  for all using (public.is_admin()) with check (public.is_admin());

-- Site settings: public read, admin full access
create policy "Public read site_settings" on public.site_settings
  for select using (true);
create policy "Admins manage site_settings" on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());
