-- ============================================================================
-- ARMKANGHORA (โหรทายหนู) — Horary Astrology Module Schema
-- Migration: 003_horary_schema.sql
-- Tables: horary_questions, horary_calculations, horary_chart_data,
--         horary_interpretations, horary_method_versions, horary_trial_usage,
--         horary_feedback (+ horary_settings)
-- Privacy: Question content & location treated as confidential (Thai PDPA).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. HORARY_METHOD_VERSIONS
create table if not exists public.horary_method_versions (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  name_th text not null,
  name_en text not null,
  status text not null default 'development_placeholder'
    check (status in ('development_placeholder', 'draft', 'verified_active', 'deprecated')),
  description text,
  rules_verified boolean not null default false,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.horary_method_versions (version, name_th, name_en, status, description, rules_verified, is_active)
values (
  '0.1.0-dev-placeholder',
  'อะแดปเตอร์พัฒนา (รอการยืนยันตำราต้นฉบับ)',
  'Development Placeholder (Awaiting Verified Rules)',
  'development_placeholder',
  'Deterministic structural placeholder used until original ARMKANGHORA Horathainu calculation rules are verified from the reference site/screenshots.',
  false,
  true
) on conflict (version) do nothing;

-- 2. HORARY_QUESTIONS (CONFIDENTIAL)
create table if not exists public.horary_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  anonymous_session_id text,
  question_text text not null check (char_length(trim(question_text)) between 5 and 500),
  category text,
  locale text not null default 'th' check (locale in ('th', 'en')),
  recorded_at timestamptz not null,
  timezone text not null default 'Asia/Bangkok',
  location_label text,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  timestamp_source text not null default 'user_confirmed'
    check (timestamp_source in ('server_capture', 'user_confirmed', 'user_adjusted')),
  idempotency_key text unique,
  expires_at timestamptz not null default (timezone('utc', now()) + interval '90 days'),
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_hq_user on public.horary_questions (user_id);
create index if not exists idx_hq_anon on public.horary_questions (anonymous_session_id);
create index if not exists idx_hq_created on public.horary_questions (created_at desc);

-- 3. HORARY_CALCULATIONS
create table if not exists public.horary_calculations (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.horary_questions(id) on delete cascade,
  method_version_id uuid references public.horary_method_versions(id) on delete set null,
  method_version text not null,
  is_development_placeholder boolean not null default true,
  status text not null default 'completed' check (status in ('completed', 'error')),
  error_message text,
  inputs jsonb not null,
  output jsonb not null,
  duration_ms integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_hc_question on public.horary_calculations (question_id);
create index if not exists idx_hc_status on public.horary_calculations (status);

-- 4. HORARY_CHART_DATA
create table if not exists public.horary_chart_data (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null unique references public.horary_calculations(id) on delete cascade,
  geometry_type text not null default 'octagonal_8_period',
  active_sector_index integer,
  sectors jsonb not null default '[]'::jsonb,
  center_label jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

-- 5. HORARY_INTERPRETATIONS
create table if not exists public.horary_interpretations (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null unique references public.horary_calculations(id) on delete cascade,
  status text not null default 'awaiting_verified_rules'
    check (status in ('awaiting_verified_rules', 'rule_generated', 'astrologer_reviewed')),
  locale text not null default 'th' check (locale in ('th', 'en')),
  facts jsonb not null default '[]'::jsonb,
  summary text not null,
  guidance text not null,
  uncertainty_note text not null,
  next_steps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 6. HORARY_TRIAL_USAGE
create table if not exists public.horary_trial_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  anonymous_session_id text,
  usage_date date not null default (timezone('Asia/Bangkok', now()))::date,
  total_count integer not null default 1 check (total_count >= 0),
  last_used_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, usage_date),
  unique (anonymous_session_id, usage_date)
);

-- 7. HORARY_FEEDBACK
create table if not exists public.horary_feedback (
  id uuid primary key default gen_random_uuid(),
  calculation_id uuid not null references public.horary_calculations(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  anonymous_session_id text,
  rating integer not null check (rating between 1 and 5),
  comment text check (comment is null or char_length(comment) <= 1000),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_hf_calc on public.horary_feedback (calculation_id);

-- Configurable Trial Settings (key-value singleton)
create table if not exists public.horary_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

-- Retention cleanup helper (invoke via pg_cron or scheduled worker)
create or replace function public.purge_expired_horary_questions()
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  delete from public.horary_questions
  where expires_at < timezone('utc', now()) and deleted_at is not null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'horary_method_versions','horary_questions','horary_calculations',
    'horary_chart_data','horary_interpretations','horary_trial_usage',
    'horary_feedback','horary_settings'
  ] loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end $$;

-- Method versions & non-secret settings: public read
create policy "hmv_public_read" on public.horary_method_versions for select using (true);
create policy "hs_public_read" on public.horary_settings for select using (key = 'public_trial_config');

-- Confidential user questions: strictly owner or admin (guest lookups stay server-side)
create policy "hq_owner_select" on public.horary_questions for select
  using (user_id = auth.uid() or public.has_role(array['admin','super_admin']));
create policy "hc_owner_select" on public.horary_calculations for select
  using (
    exists (select 1 from public.horary_questions q where q.id = question_id and q.user_id = auth.uid())
    or public.has_role(array['admin','super_admin'])
  );
create policy "hcd_owner_select" on public.horary_chart_data for select
  using (
    exists (
      select 1 from public.horary_calculations c
      join public.horary_questions q on q.id = c.question_id
      where c.id = calculation_id and q.user_id = auth.uid()
    )
    or public.has_role(array['admin','super_admin'])
  );
create policy "hi_owner_select" on public.horary_interpretations for select
  using (
    exists (
      select 1 from public.horary_calculations c
      join public.horary_questions q on q.id = c.question_id
      where c.id = calculation_id and q.user_id = auth.uid()
    )
    or public.has_role(array['admin','super_admin'])
  );
create policy "hf_owner_select" on public.horary_feedback for select
  using (user_id = auth.uid() or public.has_role(array['admin','super_admin']));
create policy "htu_admin_only" on public.horary_trial_usage for all
  using (public.has_role(array['admin','super_admin']));
