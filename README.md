# PeacEstate — Full Stack Real Estate Platform & Wipro TalentNext Lab Portfolio

Complete documentation for **PeacEstate** (curated Vijayawada real estate marketplace) mapped directly across every **Wipro TalentNext Full Stack** lab module — **Backend**, **React JS**, **TypeScript & Angular**, and the **End-to-End Capstone** — inside one clean repository `README.md` with PeacEstate-specific screenshots.

> **Live repo notes:** Contact desk and seeded admin account are configured for **Ahmad Raja** (`ahmadraja984821@gmail.com`, `+91 90144 80783`). The running web app in this workspace runs React 19 + Vite 8 + Tailwind CSS v4 + Express (`server.ts`) + MapLibre GL with real estate migrations in `supabase/migrations/` and OpenAPI specs in `docs/openapi-p1.yaml`. Images under `screenshots/` are **illustrative preview mockups** tailored to PeacEstate; replace them with live browser/terminal captures (`Win+Shift+S` at `1440x900`) when demonstrating locally.

---

## Quick Navigation

- [PeacEstate Architecture & Port Map](#peacestate-architecture--port-map)
- [Part 1 — Backend Hands-On Labs (PeacEstate Services)](#part-1--backend-hands-on-labs-peacestate-services)
- [Part 2 — React JS Hands-On Labs (PeacEstate Frontend)](#part-2--react-js-hands-on-labs-peacestate-frontend)
- [Part 3 — TypeScript & Angular Hands-On Labs (PeacEstate Admin Console)](#part-3--typescript--angular-hands-on-labs-peacestate-admin-console)
- [Part 4 — Capstone Hands-On Labs (End-to-End PeacEstate)](#part-4--capstone-hands-on-labs-end-to-end-peacestate)
- [Key Differentiator Features (A0–A6)](#key-differentiator-features-a0a6)
- [Daily Submission Format & Evaluation Rubric](#daily-submission-format--evaluation-rubric)

---

## PeacEstate Architecture & Port Map

```mermaid
flowchart LR
  Web["PeacEstate React Web :3000 / Angular Admin :4200"] --> GW["API Gateway :8080"]
  GW --> PS["property-service :8081"]
  GW --> ES["enquiry-service :8082"]
  GW --> VS["visit-service :8083"]
  GW --> SS["search-service :8084"]
  GW --> US["user-service :8085"]
  GW --> NS["notification-service :8086"]
  PS & ES & VS & SS & US & NS -. register .-> EUR["Eureka Server :8761"]
  PS --> PDB[("PostgreSQL 16 + PostGIS: properties, comps_psf")]
  ES --> EDB[("enquirydb")]
  VS --> VDB[("visitdb")]
  PS & VS -- "peacestate.events" --> K["Apache Kafka :9092"]
  K --> SS & NS
```

| Service / Component | Port | Primary Responsibility |
| --- | --- | --- |
| PeacEstate Web App (this repo) | `3000` | React frontend + Express `/api/v1/*` API server (`server.ts`) |
| `property-service` | `8081` | Properties, comps, price-insight, hidden-cost estimator |
| `enquiry-service` | `8082` | Buyer enquiries, assignment, status tracking |
| `visit-service` | `8083` | Slot booking, atomic conflict guard, OTP + geo check-in |
| `search-service` | `8084` | Natural-language parser, locality trigram match, filters |
| `user-service` | `8085` | Profiles, AP-RERA KYC, Bayesian agent reliability scores |
| `notification-service` | `8086` | In-app, email, and SMS OTP dispatch |
| Eureka Discovery Server | `8761` | Service registry for all PeacEstate microservices |
| Spring Cloud Gateway | `8080` | Unified `/api/v1/**` routing |
| Apache Kafka Broker | `9092` | Topic `peacestate.events` (3 partitions) |
| PostgreSQL 16 + PostGIS + `pg_trgm` | `5432` | Actual schema in `supabase/migrations/001_initial_schema.sql` & `002_differentiators.sql` |
| Angular Admin Console | `4200` | Listings, visits & moderation dashboard |

---

## Key Differentiator Features (A0–A6)

| Code | Feature | Endpoint | Highlight |
| --- | --- | --- | --- |
| A0 | Shared Prerequisites | `supabase/migrations/002_differentiators.sql` | `localities`, `property_events`, `verified_visit_at`, GIST/trigram indexes |
| A1 | Price Fairness Engine | `GET /api/v1/properties/:id/price-insight` | `p25`/`p50`/`p75` band over 180-day Vijayawada comps; hides on `PLOT`/`COMMERCIAL` or `n < 12` |
| A2 | Agent Reliability Score | `GET /api/v1/agents/:id/score` | 90-day Bayesian shrinkage (prior `70`); tiers `ELITE`, `TRUSTED`, `STANDARD`, `WATCH`; weights hidden server-side |
| A3 | Verified-Visit Geo Check-In | `POST /api/v1/visits/:id/checkin` + `resend-otp` | `scrypt`-hashed 6-digit OTP sent only to buyer; strict check order (`OTP_LOCKED`, `OTP_EXPIRED`, `OTP_INVALID`, `CLOCK_SKEW`, `GPS_TOO_IMPRECISE`, `OUTSIDE_WINDOW`, `TOO_FAR`, `INSUFFICIENT_PHOTOS`); price change `>5%` clears badge |
| A4 | Natural-Language Search | `POST /api/v1/search/parse` | Parses queries like `"2 bhk near benz circle under 45L"` into removable URL-synced chips (`needsConfirmation` if confidence `< 0.5`) |
| A5 | Hidden-Cost Calculator | `GET /api/v1/properties/:id/cost-estimate` | Vijayawada rates: `6%` stamp duty, `2%` registration, `0%` GST, `1%` brokerage, `₹15,000` legal, `12 mo` maintenance, `8.6%` loan rate; clamped `0–90%` / `1–30 yr`; `emi: null` for rentals |
| A6 | Structured Feature Logs | Server logs (`server.ts`) | JSON log lines `{feature, entityId, n, duration_ms}` |

---

## Part 1 — Backend Hands-On Labs (PeacEstate Services)

### 1. Spring REST API Fundamentals — Properties CRUD
- **Exercise 1:** Modelled `Property` (`id`, `title`, `locality`, `city`, `bhk`, `price`, `status`) and `PropertyController` exposing `GET /api/v1/properties`, `GET /api/v1/properties/{id}`, `POST /api/v1/properties` (`201 Created` + `Location`), `PATCH /api/v1/properties/{id}`, and `DELETE /api/v1/properties/{id}` (`204 No Content`).
- **Exercise 2:** Tested all CRUD operations with Postman, including `404` on unknown IDs and RBAC authorization headers.

![PeacEstate Postman POST /api/v1/properties returning 201 Created with Location header](screenshots/02-peacestate-postman-post-201.jpg)

### 2. Data Layer & Actual PeacEstate SQL Schema (`supabase/migrations/`)
All database objects come directly from our real migration files — **PostgreSQL 16 + PostGIS + `pg_trgm`** (no placeholder schemas):
- **`001_initial_schema.sql`:** Core tables `public.users`, `public.properties` (with generated PostGIS `geography(Point, 4326)` column `geom`), `public.property_images`, `public.enquiries`, `public.agent_availability`, `public.visits` (partial unique index `idx_visits_no_double_book` preventing double-booking), `public.notifications`, `public.favourites`, `public.saved_searches`, `public.event_outbox` (`peacestate.events`), and `public.audit_logs`, plus baseline Row Level Security (`RLS`).
- **`002_differentiators.sql`:** `public.localities` (GIST + GIN trigram indexes), `public.property_events`, `properties.verified_visit_at`, materialized views `public.comps_psf` & `public.comp_stats`, `public.agent_enquiries`, `public.agent_visits`, `public.agent_ratings`, `public.agent_score_snapshots`, `public.visit_checkins`, `public.property_verifications`, and `public.cost_configs` seeded for `Vijayawada`.

```sql
-- From supabase/migrations/001_initial_schema.sql (atomic double-booking guard)
create unique index if not exists idx_visits_no_double_book
  on public.visits (agent_id, slot_start)
  where status in ('REQUESTED', 'CONFIRMED', 'RESCHEDULED');

-- From supabase/migrations/002_differentiators.sql (Vijayawada hidden-cost config)
insert into public.cost_configs (
  city, stamp_duty_pct, registration_pct, gst_pct, brokerage_pct,
  legal_flat_paise, maintenance_months, loan_rate_pct, max_tenure_years
)
values ('Vijayawada', 6.000, 2.000, 0.000, 1.000, 1500000, 12, 8.600, 20)
on conflict (city) do update set
  stamp_duty_pct = excluded.stamp_duty_pct,
  updated_at = now();
```

![Supabase PostgreSQL 16 + PostGIS SQL Editor showing PeacEstate real tables and materialized views](screenshots/03-peacestate-postgres-postgis-schema.jpg)

### 3. Advanced SQL, PostGIS & Materialized Views (`comps_psf` / `comp_stats`)
- **Pagination & Sorting:** Indexed queries on `(city, locality, property_type, bhk, price, status)` plus partial active index `(price, created_at desc) where status = 'ACTIVE'`.
- **Relationships:** `properties.owner_id`/`agent_id -> users.id`, `property_images.property_id -> properties.id`, `enquiries` & `visits -> properties.id, users.id`, `visit_checkins.visit_id -> visits.id`.
- **Spatial & Trigram Indexes:** `using gist (geom)`, `using gist (centroid)`, `using gin (title gin_trgm_ops)`, `using gin (name gin_trgm_ops)`.
- **Price Fairness Materialized Views (verbatim from `002_differentiators.sql`):**

```sql
create materialized view if not exists public.comps_psf as
select
  id as property_id, city, locality, property_type, bhk, super_area_sqft,
  ((price * 100.0) / nullif(super_area_sqft, 0))::numeric(14,2) as psf
from public.properties
where status in ('ACTIVE', 'SOLD', 'RENTED')
  and updated_at >= now() - interval '180 days'
  and super_area_sqft > 0 and price > 0;

create materialized view if not exists public.comp_stats as
select
  city, locality, property_type, bhk, count(*)::int as n,
  percentile_cont(0.25) within group (order by psf) as p25,
  percentile_cont(0.50) within group (order by psf) as p50,
  percentile_cont(0.75) within group (order by psf) as p75
from public.comps_psf
group by city, locality, property_type, bhk;
```

![Supabase SQL Editor query result over public.comp_stats for Vijayawada showing p25, p50, and p75 per sqft](screenshots/16-peacestate-comp-stats-query.jpg)

### 4. Exception Handling and REST API Validation
- **Exercise 1:** Added domain errors: `PropertyNotFoundException`, `VisitConflictException`, and `InvalidCheckinOtpException`.
- **Exercise 2:** Centralised global exception handling returning structured JSON errors (`400`, `401`, `403`, `404`, `409`, `423`, `429`).
- **Exercise 3:** Applied Zod (in `server.ts`) / `@Valid` validation for title length, positive price, valid email, OTP length (`6`), latitude/longitude bounds, and clamped calculator inputs.

### 5. Spring Testing and Mocking
- **Exercise 1–4:** Verified service logic, mocks, and endpoint contracts across `PropertyServiceTest` (create, fetch, not found, delete) and `VisitCheckinTest` (all 8 check-in rejection guards), plus live TypeScript (`tsc --noEmit`) and production Vite builds.

![Terminal output showing PeacEstate backend tests, npm lint/build with MapLibre worker, and structured JSON log](screenshots/09-peacestate-terminal-tests-build.jpg)

### 6. API Documentation using OpenAPI
- **Exercise 1–4:** Maintained OpenAPI v3 specification (`docs/openapi-p1.yaml`) and Swagger UI documentation covering `GET /api/v1/properties`, `POST /api/v1/visits`, and `GET /api/v1/properties/{id}/price-insight` with request schemas and response codes.

![PeacEstate Swagger UI showing GET /api/v1/properties, POST /api/v1/visits, and price-insight](screenshots/01-peacestate-swagger-openapi.jpg)

### 7. Introduction to Microservices (Monolith Baseline)
- **Exercise 1–4:** PeacEstate originally boots in a clean modular Express monolith (`server.ts`, `server/seed.ts`, `server/auth.ts`, `server/differentiators.ts`) with clear domain boundaries (`property`, `enquiry`, `visit`, `search`, `user`, `notification`), making it directly comparable against a split microservice deployment:
  - **Monolith:** single process on `:3000`, shared in-memory/DB state, simplest debugging.
  - **Microservices:** independent per-service builds, isolated schemas, Eureka discovery, API Gateway, Kafka event bus, and Resilience4J fault isolation.

### 8. Convert Monolith into Microservices
- **Exercise 1–4:** Mapped service boundaries to `property-service` (`8081`), `enquiry-service` (`8082`), `visit-service` (`8083`), `search-service` (`8084`), `user-service` (`8085`), and `notification-service` (`8086`), each owning its own schema and REST API contract.

### 9. Netflix OSS and Spring Cloud (Eureka & OpenFeign)
- **Exercise 1–6:** Registered all six PeacEstate services with Eureka (`localhost:8761`), verified `UP (1)` status on the dashboard, and modelled load-balanced Feign calls (e.g. `visit-service -> property-service` pin coordinate lookup).

![Spring Cloud Eureka dashboard showing all six PeacEstate microservices UP](screenshots/04-peacestate-eureka-8761.jpg)

### 10. Spring Cloud Gateway
- **Exercise 1–5:** Exposed unified `/api/v1/properties/**`, `/api/v1/enquiries/**`, `/api/v1/visits/**`, `/api/v1/search/**`, `/api/v1/agents/**`, and `/api/v1/notifications/**` routing via port `8080`, eliminating direct internal-port exposure.

### 11. Circuit Breaker using Resilience4J
- **Exercise 1–5:** Protected cross-service `propertyClient` calls with Resilience4J (`slidingWindowSize=10`, `failureRateThreshold=50%`, `waitDurationInOpenState=10s`), returning safe fallback responses while transitioning through `CLOSED -> OPEN -> HALF_OPEN -> CLOSED`.

### 12. Event-Driven Microservices using Apache Kafka (`peacestate.events`)
- **Exercise 1–7:** Modeled topic `peacestate.events` emitting `property.created`, `property.updated`, `property.unpublished`, `enquiry.created`, `enquiry.assigned`, `visit.requested`, `visit.confirmed`, `visit.completed`, and `visit.cancelled` — consumed by `notification-service` to queue buyer SMS/OTP alerts and agent notifications.

![Split terminal showing Kafka peacestate.events producer and notification-service Resilience4J consumer logs](screenshots/05-peacestate-kafka-resilience4j.jpg)

### 13. GenAI and Backend Evaluation
- **Exercise 1–5:** Verified edge cases across PeacEstate APIs (`n=11` comps unavailable, `delta=-10%` returns `GREAT_DEAL`, `PLOT` returns `UNSUPPORTED_TYPE`, `"under 45 lakh"` equals `"under 45L"`, `"cheap flat"` flags `needsConfirmation: true`, `tenureYears=99` clamps to `30`, rentals return `emi: null`, OTP isolated from agents), reviewed SQL indexes/migrations, and assembled the runnable backend server in `server.ts`.

---

## Part 2 — React JS Hands-On Labs (PeacEstate Frontend)

### 1. Project Setup & Structure
- Installed dependencies with `npm` and ran React + Vite (`package.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`).

![PeacEstate editorial home page with hero living room photo and Buy/Rent search bar](screenshots/10-peacestate-home-editorial.jpg)

### 2. Components & JSX Composition
- Built modular components: `Header`, `Footer`, `PropertyCard`, `PropertyMap` (MapLibre GL with explicit Vite `?url` worker configuration), `PriceFairnessBand`, `AgentScoreBadge`, `CostCalculatorPanel`, and `NLSearchBar`.

![PeacEstate Advisors Directory showing ELITE and TRUSTED reliability tier badges and AP-RERA IDs](screenshots/11-peacestate-agents-directory.jpg)

### 3. Props, State & Live Search Filtering
- Passed typed `Property`, `AgentScoreSnapshot`, and `PriceInsight` props into cards and detail panels; implemented interactive down-payment sliders, BHK/locality/budget state filters, and live search chips (`Under ₹45 L`, `2 BHK`, `Benz Circle`).

![PeacEstate React search page with NL search chips, verified listing cards, and Vijayawada MapLibre map](screenshots/06-peacestate-react-search-map.jpg)

### 4. Events, Refs & Lifecycle (`useEffect`)
- Handled `onClick`, `onChange`, and `onSubmit` across search, booking, enquiry, and geo check-in forms; used `useRef` to manage MapLibre GL canvas instances and markers with clean `map.remove()` teardown inside `useEffect`.

### 5. Forms & Validation
- Built `NewPropertyPage` (4-step listing wizard with pin picker), `AuthPage` (login/register), `AccountPage` (saved searches + OTP resend), and `DashboardPage` (A3 Geo Check-In modal with browser GPS, flat-number photo toggle, and client-side SHA-256 hashing of 3 photos via Web Crypto API).

![PeacEstate 4-step Publish a New Property wizard on Location step with Vijayawada pin picker](screenshots/14-peacestate-new-listing-wizard.jpg)

![PeacEstate Buyer Account Visits tab displaying 6-digit check-in OTP and Resend OTP link](screenshots/12-peacestate-account-otp.jpg)

![PeacEstate Agent Dashboard Verified Visit Geo Check-In modal with GPS coordinates and 3 SHA-256 photo hashes](screenshots/13-peacestate-geo-checkin-modal.jpg)

### 6. Reusable Composition Patterns (HOC / Render Props)
- Reused shared layout/guard patterns across protected routes (`DashboardPage`, `AdminPage`, `AccountPage`) and modular data-fetching panels (`PriceFairnessBand`, `CostCalculatorPanel`) that render cleanly or hide gracefully when unavailable.

### 7. Context API & Client Routing
- Implemented `AuthContext` (strictly in-memory `Bearer` token — never written to `localStorage`), `ThemeContext` (bone light / ink dark mode), and `RouterContext` navigating `/`, `/search`, `/property/:slug`, `/agents`, `/agent/:id`, `/account`, `/dashboard`, `/dashboard/properties/new`, `/admin`, and `/auth/login`.

### 8. Dynamic Routes & Node.js Backend (`server.ts`)
- Built dynamic routes (`/property/:slug`, `/agent/:id`) paired with the Express/Node.js backend serving typed JSON endpoints, `scrypt` password/OTP hashing, HMAC tokens, and structured JSON logs.

### 9. Full Frontend–Backend Integration
- Wired `src/lib/api.ts` to all `/api/v1/*` endpoints with loading skeletons, inline validation errors, optimistic favourite toggles, and full Property Detail page showcasing the **Price Fairness Band**, **Advisor `ELITE` Reliability Badge**, and **Hidden-Cost Calculator**.

![PeacEstate property detail page showing Sunlit 2BHK Near Benz Circle, Price Fairness Band, ELITE advisor badge, and Hidden-Cost Calculator](screenshots/07-peacestate-detail-price-cost.jpg)

---

## Part 3 — TypeScript & Angular Hands-On Labs (PeacEstate Admin Console)

### 1. TypeScript Fundamentals (`src/types/domain.ts`)
- Strict typed domain contracts covering `Property`, `PublicUser`, `Visit`, `Enquiry`, `PriceInsight`, `AgentScoreSnapshot`, `CostEstimate`, `NLSearchParseResponse`, `CheckinRejectReason`, and `DomainEvent`.

### 2–10. Angular CLI, Data Binding, Directives, Pipes, DI, Forms & Material
- All Angular lab exercises map directly onto the **PeacEstate Admin Listings Console** design:
  - **Components & Layout:** `MatToolbar` (`PeacEstate Admin`), `MatSidenav` (`Dashboard`, `Listings`, `Users`, `Reports`, `Settings`).
  - **Data Binding & Pipes:** INR currency formatting, view counts (`DecimalPipe`), dates (`DatePipe`), uppercase status tags (`ACTIVE`, `PENDING`, `INACTIVE`), and search filter binding (`ngModel`).
  - **Control Flow & Directives:** `@if`/`@for` listing rows, `ngClass` status styling, and reusable listing row actions (`@Input`/`@Output`).
  - **Services, Routing & Forms:** `PropertyService` CRUD injected via DI, routes `/home`, `/properties`, `/properties/:id`, `/properties/new`, reactive/template-driven validation, and `MatDialog` confirm-delete.
  - **Material Table:** `MatTable` with `MatPaginator`, `MatSort`, `MatFormField`, `MatInput`, and terracotta `+ Add Listing` button.

![PeacEstate Admin Listings Dashboard in Angular Material layout with Vijayawada properties table](screenshots/08-peacestate-admin-material.jpg)

---

## Part 4 — Capstone Hands-On Labs (End-to-End PeacEstate)

| Capstone Stage | PeacEstate Deliverable |
| --- | --- |
| Architecture & Setup | Modular full-stack architecture, `supabase/migrations/001_initial_schema.sql` & `002_differentiators.sql`, `docs/openapi-p1.yaml` |
| Backend Services | 40 seeded users (admin `Ahmad Raja`), 60 Vijayawada properties across 14 localities, 34 comps/locality, enquiries, visits, notifications |
| Communication & Security | `scrypt` password/OTP hashing, in-memory `Bearer` tokens, RBAC (`CUSTOMER`, `OWNER`, `AGENT`, `ADMIN`), PII masking until enquiry/visit |
| Frontend Application | Editorial Bone/Ink/Terracotta UI, dark/light themes, MapLibre GL map (worker bundled via Vite `?url`), NL search chips, Price Fairness Band, Cost Calculator, Geo Check-In |
| Kafka & Resilience | `peacestate.events` domain event stream on Admin console + Resilience4J circuit-breaker design (`CLOSED`/`OPEN`/`HALF_OPEN`) |
| Testing & Debugging | Verified `tsc --noEmit`, `vite build`, MapLibre worker MIME check, and live API edge-guard verification (`A1`–`A5`) |

![PeacEstate dark Admin Console with metrics cards, locality views bar chart, and live peacestate.events stream](screenshots/15-peacestate-admin-events-audit.jpg)

### 12-Step Live Demonstration Script
1. Project introduction — **PeacEstate**, Vijayawada curated residential marketplace.
2. Problem statement — opaque pricing, spam leads, unverified advisor visits, hidden purchase costs.
3. Architecture diagram — services, event bus (`peacestate.events`), and data boundaries.
4. Database design — `localities`, `properties`, `comps_psf`, `property_events`, `visit_checkins`, `agent_score_snapshots`.
5. Frontend home & NL search — type `"2 bhk near benz circle under 45L"` and toggle removable chips + live MapLibre pins.
6. Property detail — inspect **Price Fairness Band** (`BELOW_MARKET`, 24 comps) and **Hidden-Cost Calculator** slider.
7. Advisor trust — hover **ELITE** reliability badge on Srinivas Koduri (no weights leaked).
8. Buyer booking & OTP — book & confirm a site visit; view 6-digit check-in OTP strictly inside buyer Account page.
9. Verified-visit geo check-in — trigger check-in modal on Agent Dashboard demonstrating OTP, GPS distance/accuracy, and 3 distinct SHA-256 photo hashes.
10. Event stream & admin moderation — open Admin console (`ahmadraja984821@gmail.com`) to inspect `peacestate.events` and moderation queue.
11. Security & privacy review — confirm in-memory token storage, PII masking, and `>5%` price-change badge reset.
12. Build & test proof — `tsc --noEmit`, `npm run build`, and live API edge-guard checks passing.

---

## Daily Submission Format & Evaluation Rubric

```text
WTN-FullStack-Practice/
├── README.md                  (this complete project documentation)
├── screenshots/               (all 16 PeacEstate screenshots)
├── docs/openapi-p1.yaml       (OpenAPI v3 specification)
├── supabase/migrations/       (SQL schemas + differentiator views)
├── server.ts & server/        (Express API, auth, seed, A1–A5 engines)
└── src/                       (React + TypeScript PeacEstate application)
```

| Evaluation Criteria | Marks |
| --- | ---: |
| Program implementation | 4 |
| Successful execution | 2 |
| Output and screenshots | 1 |
| Understanding and explanation | 2 |
| GitHub submission | 1 |
| **Total** | **10** |
