-- PeacEstate — Differentiator Features Migrations (003–007 equivalent)
-- All money is BIGINT in paise. All geo is PostGIS GEOGRAPHY(Point,4326).

create extension if not exists postgis;
create extension if not exists pg_trgm;

-- A0. Shared Prerequisites
create table if not exists public.localities (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  name text not null,
  aliases text[] not null default '{}',
  centroid geography(Point, 4326) not null,
  unique (city, name)
);

create index if not exists idx_localities_centroid on public.localities using gist (centroid);
create index if not exists idx_localities_name_trgm on public.localities using gin (name gin_trgm_ops);

create table if not exists public.property_events (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  kind text not null,
  actor_id uuid references public.users(id) on delete set null,
  at timestamptz not null default now(),
  meta jsonb not null default '{}'::jsonb
);

create index if not exists idx_property_events_lookup on public.property_events (property_id, kind, at desc);

alter table public.properties add column if not exists verified_visit_at timestamptz;

-- A1. Price Fairness Engine (Materialized views)
create materialized view if not exists public.comps_psf as
select
  id as property_id,
  city,
  locality,
  property_type,
  bhk,
  super_area_sqft,
  ((price * 100.0) / nullif(super_area_sqft, 0))::numeric(14,2) as psf
from public.properties
where status in ('ACTIVE', 'SOLD', 'RENTED')
  and updated_at >= now() - interval '180 days'
  and super_area_sqft > 0
  and price > 0;

create unique index if not exists idx_comps_psf_property on public.comps_psf (property_id);

create materialized view if not exists public.comp_stats as
select
  city,
  locality,
  property_type,
  bhk,
  count(*)::int as n,
  percentile_cont(0.25) within group (order by psf) as p25,
  percentile_cont(0.50) within group (order by psf) as p50,
  percentile_cont(0.75) within group (order by psf) as p75
from public.comps_psf
group by city, locality, property_type, bhk;

-- A2. Agent Reliability Score
create table if not exists public.agent_enquiries (
  enquiry_id uuid primary key,
  agent_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  first_response_at timestamptz
);

create table if not exists public.agent_visits (
  visit_id uuid primary key,
  agent_id uuid not null references public.users(id) on delete cascade,
  status text not null,
  slot_start timestamptz not null
);

create table if not exists public.agent_ratings (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.agent_score_snapshots (
  agent_id uuid primary key references public.users(id) on delete cascade,
  raw_score numeric(6,2) not null,
  final_score numeric(6,2) not null,
  tier text not null,
  featured_eligible boolean not null default false,
  enquiries int not null default 0,
  response_median_min numeric(8,2) not null default 0,
  no_show_rate numeric(6,4) not null default 0,
  conversion_rate numeric(6,4) not null default 0,
  avg_rating numeric(4,2) not null default 0,
  computed_at timestamptz not null default now()
);

-- A3. Verified-Visit Geo Check-In
create table if not exists public.visit_checkins (
  visit_id uuid primary key references public.visits(id) on delete cascade,
  agent_id uuid not null references public.users(id) on delete cascade,
  otp_hash text not null,
  otp_expires_at timestamptz not null,
  attempts int not null default 0,
  lat double precision,
  lng double precision,
  accuracy_m numeric(8,2),
  distance_m numeric(10,2),
  photo_hashes text[] not null default '{}',
  completed_at timestamptz,
  reject_reason text
);

create table if not exists public.property_verifications (
  property_id uuid primary key references public.properties(id) on delete cascade,
  visit_id uuid not null references public.visits(id) on delete cascade,
  agent_id uuid not null references public.users(id) on delete cascade,
  distance_m numeric(10,2) not null,
  photos text[] not null default '{}',
  verified_at timestamptz not null default now()
);

-- A5. Hidden-Cost Calculator
create table if not exists public.cost_configs (
  city text primary key,
  stamp_duty_pct numeric(6,3) not null,
  registration_pct numeric(6,3) not null,
  gst_pct numeric(6,3) not null,
  brokerage_pct numeric(6,3) not null,
  legal_flat_paise bigint not null,
  maintenance_months int not null,
  loan_rate_pct numeric(6,3) not null,
  max_tenure_years int not null,
  updated_at timestamptz not null default now()
);

insert into public.cost_configs (
  city, stamp_duty_pct, registration_pct, gst_pct, brokerage_pct,
  legal_flat_paise, maintenance_months, loan_rate_pct, max_tenure_years
)
values ('Vijayawada', 6.000, 2.000, 0.000, 1.000, 1500000, 12, 8.600, 20)
on conflict (city) do update set
  stamp_duty_pct = excluded.stamp_duty_pct,
  registration_pct = excluded.registration_pct,
  gst_pct = excluded.gst_pct,
  brokerage_pct = excluded.brokerage_pct,
  legal_flat_paise = excluded.legal_flat_paise,
  maintenance_months = excluded.maintenance_months,
  loan_rate_pct = excluded.loan_rate_pct,
  max_tenure_years = excluded.max_tenure_years,
  updated_at = now();
