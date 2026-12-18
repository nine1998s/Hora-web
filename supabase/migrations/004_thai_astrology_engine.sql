-- ============================================================================
-- ARMKANGHORA (โหรทายหนู) — Thai Astrology Calculation Engine Schema
-- Migration: 004_thai_astrology_engine.sql
-- Scope: 15 normalized tables for natal/transit calculations, method versioning,
--        reports, MyHora benchmark tracking, and audit logs.
-- Privacy: Strict Row Level Security protecting personal birth coordinates/times.
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 1. ASTROLOGY_PROFILES
create table if not exists public.astrology_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references public.profiles(id) on delete set null,
  display_name text,
  preferred_locale text not null default 'th' check (preferred_locale in ('th', 'en')),
  notes text,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_astro_profiles_owner on public.astrology_profiles (owner_user_id);

-- 2. BIRTH_LOCATIONS
create table if not exists public.birth_locations (
  id uuid primary key default gen_random_uuid(),
  country text not null default 'Thailand',
  province text,
  district text,
  label text not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  iana_timezone text not null,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_birth_locations_label on public.birth_locations (lower(label));

-- 3. BIRTH_INFORMATION
create table if not exists public.birth_information (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.astrology_profiles(id) on delete cascade,
  location_id uuid references public.birth_locations(id) on delete set null,
  calendar_era text not null default 'BE' check (calendar_era in ('BE', 'CE')),
  original_date_str text not null,
  gregorian_date date not null,
  local_time text, -- preserved HH:MM:SS as entered
  time_accuracy text not null default 'exact' check (time_accuracy in ('exact', 'approximate', 'unknown')),
  iana_timezone text not null,
  utc_offset_minutes integer not null,
  is_dst boolean not null default false,
  utc_timestamp timestamptz not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_birth_info_profile on public.birth_information (profile_id);

-- 4. TRANSIT_INPUTS
create table if not exists public.transit_inputs (
  id uuid primary key default gen_random_uuid(),
  calendar_era text not null default 'BE' check (calendar_era in ('BE', 'CE')),
  original_date_str text not null,
  local_time text not null,
  iana_timezone text not null,
  utc_offset_minutes integer not null,
  utc_timestamp timestamptz not null,
  location_label text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default timezone('utc', now())
);

-- 5. CALCULATION_METHODS
create table if not exists public.calculation_methods (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_th text not null,
  name_en text not null,
  description text,
  validation_status text not null default 'UNVERIFIED'
    check (validation_status in ('PASS', 'FAIL', 'UNVERIFIED', 'NOT IMPLEMENTED', 'INCOMPATIBLE METHOD')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now())
);

-- 6. CALCULATION_METHOD_VERSIONS
create table if not exists public.calculation_method_versions (
  id uuid primary key default gen_random_uuid(),
  method_id uuid not null references public.calculation_methods(id) on delete cascade,
  version text not null,
  ephemeris_name text not null,
  ephemeris_version text not null,
  license text not null,
  constants jsonb not null default '{}'::jsonb,
  is_current boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  unique (method_id, version)
);

-- 7. AYANAMSA_SETTINGS
create table if not exists public.ayanamsa_settings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_th text not null,
  name_en text not null,
  epoch_jd double precision not null,
  epoch_value_deg double precision not null,
  precession_arcsec_per_year double precision not null,
  reference_note text,
  created_at timestamptz not null default timezone('utc', now())
);

-- 8. ASTROLOGY_CALCULATIONS (extends existing table from 002 safely)
create table if not exists public.astrology_calculations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now())
);
alter table public.astrology_calculations
  add column if not exists input_hash text,
  add column if not exists birth_info_id uuid references public.birth_information(id) on delete set null,
  add column if not exists transit_input_id uuid references public.transit_inputs(id) on delete set null,
  add column if not exists method_version_id uuid references public.calculation_method_versions(id) on delete set null,
  add column if not exists ayanamsa_code text,
  add column if not exists ayanamsa_deg double precision,
  add column if not exists engine_version text,
  add column if not exists result_payload jsonb;
create index if not exists idx_astro_calc_input_hash on public.astrology_calculations (input_hash);

-- 9. PLANETARY_POSITIONS
create table if not exists public.planetary_positions (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null references public.astrology_calculations(id) on delete cascade,
  chart_kind text not null default 'natal' check (chart_kind in ('natal', 'transit')),
  planet_code text not null,
  longitude_tropical double precision not null,
  longitude_sidereal double precision not null,
  latitude double precision,
  distance_au double precision,
  speed_deg_per_day double precision,
  is_retrograde boolean not null default false,
  sign_index integer not null check (sign_index between 0 and 11),
  degree_in_sign double precision not null,
  nakshatra_index integer check (nakshatra_index between 0 and 26),
  pada integer check (pada between 1 and 4),
  house_number integer check (house_number between 1 and 12)
);
create index if not exists idx_planet_pos_calc on public.planetary_positions (calculation_id, chart_kind);

-- 10. ASCENDANT_RESULTS
create table if not exists public.ascendant_results (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null references public.astrology_calculations(id) on delete cascade,
  chart_kind text not null default 'natal' check (chart_kind in ('natal', 'transit')),
  method_code text not null,
  longitude_deg double precision not null,
  sign_index integer not null check (sign_index between 0 and 11),
  degree_in_sign double precision not null,
  validation_status text not null default 'UNVERIFIED'
);
create index if not exists idx_asc_results_calc on public.ascendant_results (calculation_id);

-- 11. HOUSE_POSITIONS
create table if not exists public.house_positions (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null references public.astrology_calculations(id) on delete cascade,
  system_code text not null,
  house_number integer not null check (house_number between 1 and 12),
  cusp_longitude double precision not null,
  sign_index integer not null check (sign_index between 0 and 11)
);
create index if not exists idx_house_pos_calc on public.house_positions (calculation_id);

-- 12. ASTROLOGY_REPORTS
create table if not exists public.astrology_reports (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null references public.astrology_calculations(id) on delete cascade,
  owner_user_id uuid references public.profiles(id) on delete set null,
  locale text not null default 'th' check (locale in ('th', 'en')),
  title text not null,
  summary jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 13. BENCHMARK_CASES
create table if not exists public.benchmark_cases (
  id uuid primary key default gen_random_uuid(),
  case_code text not null unique,
  source_name text not null default 'myhora',
  category text not null,
  input_payload jsonb not null,
  reference_settings jsonb not null,
  reference_output jsonb,
  capture_date date,
  evidence_note text,
  status text not null default 'UNVERIFIED'
    check (status in ('PASS', 'FAIL', 'UNVERIFIED', 'NOT IMPLEMENTED', 'INCOMPATIBLE METHOD')),
  created_at timestamptz not null default timezone('utc', now())
);

-- 14. BENCHMARK_RESULTS
create table if not exists public.benchmark_results (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.benchmark_cases(id) on delete cascade,
  engine_version text not null,
  actual_output jsonb not null,
  max_diff_deg double precision,
  status text not null
    check (status in ('PASS', 'FAIL', 'UNVERIFIED', 'NOT IMPLEMENTED', 'INCOMPATIBLE METHOD')),
  diff_details jsonb not null default '[]'::jsonb,
  executed_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_bench_results_case on public.benchmark_results (case_id);

-- 15. ASTROLOGY_AUDIT_LOGS
create table if not exists public.astrology_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);
create index if not exists idx_astro_audit_created on public.astrology_audit_logs (created_at desc);

-- Seed reference ayanamsas & calculation methods
insert into public.ayanamsa_settings (code, name_th, name_en, epoch_jd, epoch_value_deg, precession_arcsec_per_year, reference_note) values
  ('lahiri', 'ลาหิรี / จิตรปักษ์', 'Lahiri / Chitrapaksha', 2451545.0, 23.8530556, 50.290966, 'IAU Chitrapaksha J2000 reference'),
  ('fagan_bradley', 'ฟาแกน-แบรดลีย์', 'Fagan-Bradley', 2451545.0, 24.7364, 50.290966, 'Western sidereal J2000 reference'),
  ('raman', 'รามณะ (B.V. Raman)', 'B.V. Raman', 2451545.0, 22.4167, 50.290966, 'Raman J2000 reference'),
  ('krishnamurti', 'กฤษณะมูรติ (KP)', 'Krishnamurti (KP)', 2451545.0, 23.7767, 50.290966, 'KP new ayanamsa J2000 approximation'),
  ('tropical', 'สายนะ (ไม่ตัดอายนางศะ)', 'Tropical (0°)', 2451545.0, 0.0, 0.0, 'Vernal equinox 0° Aries')
on conflict (code) do nothing;

insert into public.calculation_methods (code, name_th, name_en, description, validation_status) values
  ('nirayana', 'นิรายนะวิธี (ดาราศาสตร์)', 'Nirayana (Sidereal)', 'VSOP87/ELP2000 geocentric apparent coordinates via astronomy-engine (MIT) minus selected Ayanamsa.', 'UNVERIFIED'),
  ('suriyayatra', 'คัมภีร์สุริยยาตร์ (ดั้งเดิม)', 'Classical Thai Suriyayatra', 'Independent classical Chulasakarat / Ahargana mean + manda equations.', 'UNVERIFIED')
on conflict (code) do nothing;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'astrology_profiles','birth_locations','birth_information','transit_inputs',
    'calculation_methods','calculation_method_versions','ayanamsa_settings',
    'astrology_calculations','planetary_positions','ascendant_results',
    'house_positions','astrology_reports','benchmark_cases',
    'benchmark_results','astrology_audit_logs'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- Public metadata tables (read-only)
drop policy if exists "cm_public_read" on public.calculation_methods;
create policy "cm_public_read" on public.calculation_methods for select using (true);
drop policy if exists "cmv_public_read" on public.calculation_method_versions;
create policy "cmv_public_read" on public.calculation_method_versions for select using (true);
drop policy if exists "as_public_read" on public.ayanamsa_settings;
create policy "as_public_read" on public.ayanamsa_settings for select using (true);

-- Private user profiles & reports (owner or admin only)
drop policy if exists "ap_owner_all" on public.astrology_profiles;
create policy "ap_owner_all" on public.astrology_profiles for all
  using (owner_user_id = auth.uid() or public.has_role(array['admin','super_admin']))
  with check (owner_user_id = auth.uid() or public.has_role(array['admin','super_admin']));

drop policy if exists "ar_owner_select" on public.astrology_reports;
create policy "ar_owner_select" on public.astrology_reports for select
  using (owner_user_id = auth.uid() or public.has_role(array['admin','super_admin']));

drop policy if exists "aal_admin_select" on public.astrology_audit_logs;
create policy "aal_admin_select" on public.astrology_audit_logs for select
  using (public.has_role(array['admin','super_admin']));
