-- =====================================================================
-- Fase 3 · Panel /admin y puerta /checkin
-- - Cortesías con un nombre por acceso (igual que la compra: sin DNI).
-- - Auditoría simple de acciones del staff.
-- Todo se ejecuta SOLO desde el servidor (nada expuesto a anon).
-- =====================================================================

-- Cortesías: p_names = ["Nombre 1", "Nombre 2", ...] (1 a 20). Descuentan aforo global, no stock de lotes.
create or replace function issue_courtesy(
  p_event_id uuid, p_category text, p_names jsonb, p_email text, p_phone text
) returns text
language plpgsql as $$
declare ev events%rowtype; v_order uuid; v_token text; v_qty int; v_name text; i int;
begin
  if p_category not in ('CORTESÍA GENERAL','CORTESÍA VIP','PRENSA / STAFF') then raise exception 'INVALID_CATEGORY'; end if;
  if p_names is null or jsonb_typeof(p_names) <> 'array' then raise exception 'ATTENDEES_REQUIRED'; end if;
  v_qty := jsonb_array_length(p_names);
  if v_qty < 1 or v_qty > 20 then raise exception 'INVALID_QTY'; end if;
  for i in 0..v_qty - 1 loop
    if length(trim(coalesce(p_names->>i, ''))) < 3 then raise exception 'ATTENDEES_REQUIRED'; end if;
  end loop;

  select * into ev from events where id = p_event_id for update;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if event_committed_qty(p_event_id) + v_qty > ev.total_capacity then raise exception 'CAPACITY_EXCEEDED'; end if;

  insert into orders (event_id, buyer_name, buyer_email, buyer_phone, order_type, total_amount, payment_status)
  values (p_event_id, trim(p_names->>0),
          lower(coalesce(nullif(trim(p_email), ''), 'sin-email@cortesia.nodo')),
          nullif(trim(p_phone), ''), 'COURTESY', 0, 'PAID')
  returning id, public_access_token into v_order, v_token;

  for i in 0..v_qty - 1 loop
    v_name := trim(p_names->>i);
    insert into tickets (order_id, event_id, tier_id, category_label, is_vip, is_courtesy, qr_token, short_code, attendee_name, attendee_dni)
    values (v_order, p_event_id, null, p_category, p_category = 'CORTESÍA VIP', true,
            'NODO-' || encode(gen_random_bytes(16), 'hex'), nodo_short_code(), v_name, null);
  end loop;
  return v_token;
end $$;

-- Auditoría de acciones del staff (quién editó qué y cuándo) -------------
create table if not exists staff_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  role text not null check (role in ('ADMIN','DOOR_STAFF')),
  staff_name text not null,
  action text not null,
  event_id uuid references events(id) on delete set null,
  detail jsonb not null default '{}'::jsonb
);
create index if not exists idx_staff_audit_at on staff_audit(at desc);
alter table staff_audit enable row level security;

create index if not exists idx_tickets_event_status on tickets(event_id, status);

do $$
begin
  revoke all on function issue_courtesy(uuid,text,jsonb,text,text) from public;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function issue_courtesy(uuid,text,jsonb,text,text) from anon, authenticated;
    revoke all on staff_audit from anon, authenticated;
  end if;
end $$;
