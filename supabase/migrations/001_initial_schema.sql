-- PeacEstate — PostgreSQL 16 + PostGIS Schema (Supabase compatible)
-- Covers all 7 logical service domains with strict constraints, GIST/btree/trigram indexes,
-- idempotent event outbox, double-booking prevention, and Row Level Security.

create extension if not exists "pgcrypto";
create extension if not exists "postgis";
create extension if not exists "pg_trgm";

-- Enums
do $$ begin
  create type user_role as enum ('CUSTOMER', 'OWNER', 'AGENT', 'ADMIN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type kyc_status as enum ('PENDING', 'VERIFIED', 'REJECTED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type listing_type as enum ('SALE', 'RENT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type property_type as enum ('APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'PG');
exception when duplicate_object then null; end $$;

do $$ begin
  create type furnishing_type as enum ('UNFURNISHED', 'SEMI', 'FURNISHED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type property_status as enum ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'PAUSED', 'SOLD', 'RENTED', 'REJECTED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type enquiry_status as enum ('NEW', 'ASSIGNED', 'CONTACTED', 'CLOSED', 'LOST');
exception when duplicate_object then null; end $$;

do $$ begin
  create type visit_mode as enum ('IN_PERSON', 'VIDEO');
exception when duplicate_object then null; end $$;

do $$ begin
  create type visit_status as enum ('REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
exception when duplicate_object then null; end $$;

do $$ begin
  create type notification_channel as enum ('EMAIL', 'SMS', 'INAPP');
exception when duplicate_object then null; end $$;

-- Users & Auth profiles
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  role user_role not null default 'CUSTOMER',
  full_name text not null,
  email text not null unique,
  phone text,
  password_hash text not null,
  avatar_url text,
  kyc_status kyc_status not null default 'PENDING',
  agency_name text,
  rera_id text,
  bio text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Properties (owned by PropertyService)
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.users(id) on delete set null,
  agent_id uuid references public.users(id) on delete set null,
  title text not null,
  slug text not null unique,
  description text not null,
  listing_type listing_type not null,
  property_type property_type not null,
  bhk integer not null default 0,
  bathrooms integer not null default 1,
  balconies integer not null default 0,
  super_area_sqft integer not null,
  carpet_area_sqft integer not null,
  floor integer not null default 0,
  total_floors integer not null default 1,
  age_years integer not null default 0,
  furnishing furnishing_type not null default 'SEMI',
  price numeric(14,2) not null,
  deposit numeric(14,2) not null default 0,
  maintenance_pm numeric(10,2) not null default 0,
  negotiable boolean not null default true,
  availability_date date not null default current_date,
  status property_status not null default 'PENDING_REVIEW',
  address_line text not null,
  locality text not null,
  city text not null default 'Vijayawada',
  state text not null default 'Andhra Pradesh',
  pincode text not null,
  lat double precision not null,
  lng double precision not null,
  geom geography(Point, 4326) generated always as (ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography) stored,
  amenities text[] not null default '{}',
  rera_approved boolean not null default false,
  views_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_properties_geom on public.properties using gist (geom);
create index if not exists idx_properties_search on public.properties (city, locality, property_type, bhk, price, status);
create index if not exists idx_properties_active on public.properties (price, created_at desc) where status = 'ACTIVE';
create index if not exists idx_properties_title_trgm on public.properties using gin (title gin_trgm_ops);
create index if not exists idx_properties_desc_trgm on public.properties using gin (description gin_trgm_ops);

-- Property images
create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_key text not null,
  alt text not null,
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  width integer not null default 1200,
  height integer not null default 900
);

create index if not exists idx_property_images_prop on public.property_images (property_id, sort_order);

-- Enquiries
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  customer_id uuid not null references public.users(id) on delete cascade,
  agent_id uuid references public.users(id) on delete set null,
  message text not null,
  budget numeric(14,2),
  status enquiry_status not null default 'NEW',
  created_at timestamptz not null default now()
);

create index if not exists idx_enquiries_agent on public.enquiries (agent_id, status, created_at desc);

-- Agent availability
create table if not exists public.agent_availability (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.users(id) on delete cascade,
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  unique (agent_id, slot_start)
);

-- Site visits (atomic double-booking guard)
create table if not exists public.visits (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  customer_id uuid not null references public.users(id) on delete cascade,
  agent_id uuid not null references public.users(id) on delete cascade,
  slot_start timestamptz not null,
  slot_end timestamptz not null,
  mode visit_mode not null default 'IN_PERSON',
  status visit_status not null default 'REQUESTED',
  notes text,
  cancel_reason text,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_visits_no_double_book
  on public.visits (agent_id, slot_start)
  where status in ('REQUESTED', 'CONFIRMED', 'RESCHEDULED');

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  channel notification_channel not null default 'INAPP',
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  sent_at timestamptz not null default now(),
  status text not null default 'SENT'
);

create index if not exists idx_notifications_user on public.notifications (user_id, sent_at desc);

-- Saved searches & favourites
create table if not exists public.favourites (
  user_id uuid not null references public.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text not null,
  query_params jsonb not null,
  created_at timestamptz not null default now()
);

-- Transactional event outbox (peacestate.events contract)
create table if not exists public.event_outbox (
  event_id uuid primary key default gen_random_uuid(),
  event_type text not null,
  version text not null default '1.0',
  payload jsonb not null,
  occurred_at timestamptz not null default now(),
  published_at timestamptz
);

-- Audit logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Row Level Security baseline
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.enquiries enable row level security;
alter table public.visits enable row level security;
alter table public.notifications enable row level security;
alter table public.favourites enable row level security;
alter table public.saved_searches enable row level security;

drop policy if exists "Public can read active properties" on public.properties;
create policy "Public can read active properties"
  on public.properties for select
  using (status = 'ACTIVE');

drop policy if exists "Public can read images of active properties" on public.property_images;
create policy "Public can read images of active properties"
  on public.property_images for select
  using (exists (
    select 1 from public.properties p
    where p.id = property_images.property_id and p.status = 'ACTIVE'
  ));
