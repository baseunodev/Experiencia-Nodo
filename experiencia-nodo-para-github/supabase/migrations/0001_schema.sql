-- =====================================================================
-- EXPERIENCIA NODO · Plataforma + Ticketera propia · Esquema v1.0
-- Compatible con Supabase (PostgreSQL 15+). Ejecutar en SQL Editor o via
-- `npm run db:setup` (usa DATABASE_URL).
-- =====================================================================
create extension if not exists pgcrypto;

-- 1. Eventos ------------------------------------------------------------
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  format text not null check (format in ('NODO_CENTRAL','NODO_HOUSE','UMBRAL')),
  title text not null,
  subtitle text,
  tagline text not null default 'DONDE TODO CONVERGE',
  city text not null default 'Corrientes Capital',
  event_date timestamptz not null,
  date_to_confirm boolean not null default false,
  doors_open_label text default '23:30 HS',
  venue_name text not null,
  venue_address text,
  hide_venue_publicly boolean not null default true,
  total_capacity integer not null default 500 check (total_capacity > 0),
  campaign_mode text not null default 'VENTA_ACTIVA'
    check (campaign_mode in ('MISTERIO','REVELACION','VENTA_ACTIVA','AGOTADO','ARCHIVO')),
  sales_open_at timestamptz,               -- para cuenta regresiva en REVELACION
  ticker_text text,
  show_foliage_texture boolean not null default true,
  promo_field_enabled boolean not null default true,
  description text,
  recap_url text,                          -- galería / recap post-evento (ARCHIVO)
  faq_json jsonb not null default '[]'::jsonb,
  -- Costos proyectados (privados: solo /admin)
  cost_venue numeric(12,2) not null default 0,
  cost_production numeric(12,2) not null default 0,
  cost_marketing numeric(12,2) not null default 0,
  cost_operations numeric(12,2) not null default 0,
  costs_are_reference boolean not null default true,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Lotes --------------------------------------------------------------
create table if not exists ticket_tiers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  description text,
  benefits jsonb not null default '[]'::jsonb,
  price numeric(12,2) not null check (price >= 0),
  total_stock integer not null check (total_stock >= 0),
  sold_count integer not null default 0 check (sold_count >= 0),
  max_per_order integer not null default 4 check (max_per_order >= 1),
  is_vip boolean not null default false,
  is_active boolean not null default true,
  auto_activate_next boolean not null default true,
  show_price_when_upcoming boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint tier_stock_bounds check (sold_count <= total_stock)
);

-- 3. Órdenes (reserva temporal + preparada para Mercado Pago) ----------
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  public_access_token text unique not null default encode(gen_random_bytes(16),'hex'),
  event_id uuid not null references events(id) on delete restrict,
  buyer_name text,
  buyer_email text,
  buyer_dni text,
  buyer_phone text,
  promo_code text,
  order_type text not null default 'PURCHASE' check (order_type in ('PURCHASE','COURTESY')),
  total_amount numeric(12,2) not null default 0,
  payment_status text not null default 'RESERVED'
    check (payment_status in ('RESERVED','PENDING_MP','PAID','SIMULATED_PAID','EXPIRED','CANCELLED')),
  expires_at timestamptz,
  mp_preference_id text,
  mp_payment_id text,
  created_at timestamptz not null default now(),
  -- Mientras está RESERVED (hold de 10 min) todavía no hay datos del comprador.
  constraint buyer_required_when_issued check (
    payment_status in ('RESERVED','EXPIRED','CANCELLED','PENDING_MP')
    or (buyer_name is not null and buyer_email is not null and buyer_dni is not null)
  )
);

-- 4. Items de orden -----------------------------------------------------
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  tier_id uuid references ticket_tiers(id) on delete set null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

-- 5. Tickets ------------------------------------------------------------
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  event_id uuid not null references events(id) on delete restrict,
  tier_id uuid references ticket_tiers(id) on delete set null,
  category_label text not null,
  is_vip boolean not null default false,
  is_courtesy boolean not null default false,
  qr_token text unique not null,
  short_code text unique not null,
  attendee_name text not null,
  attendee_dni text not null,
  status text not null default 'VALID' check (status in ('VALID','USED','REVOKED')),
  checked_in_at timestamptz,
  checked_in_by text,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Waitlist -----------------------------------------------------------
create table if not exists waitlist_leads (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete set null,
  target_format text not null default 'NODO_CENTRAL',
  full_name text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now()
);

-- 7. Rate limiting (login, mis-accesos, checkout) -----------------------
create table if not exists rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

create index if not exists idx_tickets_qr_token on tickets(qr_token);
create index if not exists idx_tickets_short_code on tickets(short_code);
create index if not exists idx_tickets_event_dni on tickets(event_id, attendee_dni);
create index if not exists idx_tickets_order on tickets(order_id);
create index if not exists idx_orders_lookup on orders(buyer_email, buyer_dni);
create index if not exists idx_orders_public_token on orders(public_access_token);
create index if not exists idx_orders_hold on orders(event_id, payment_status, expires_at);
create index if not exists idx_items_tier on order_items(tier_id);
create index if not exists idx_waitlist_email on waitlist_leads(lower(email), target_format);

-- Vista pública sin costos ---------------------------------------------
create or replace view public_events as
  select id, slug, format, title, subtitle, tagline, city, event_date, date_to_confirm,
         doors_open_label,
         case when hide_venue_publicly then null else venue_name end as venue_name,
         case when hide_venue_publicly then null else venue_address end as venue_address,
         hide_venue_publicly, total_capacity, campaign_mode, sales_open_at, ticker_text,
         show_foliage_texture, promo_field_enabled, description, recap_url, faq_json, is_featured
  from events;
