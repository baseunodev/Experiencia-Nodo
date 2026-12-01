-- =====================================================================
-- Lógica transaccional (RPC). Todas se ejecutan SOLO desde el servidor.
-- =====================================================================

create or replace function nodo_short_code() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- sin 0/O/1/I/L
  b bytea; code text; i int;
begin
  loop
    b := gen_random_bytes(4);
    code := 'ND-';
    for i in 0..3 loop
      code := code || substr(alphabet, (get_byte(b, i) % length(alphabet)) + 1, 1);
    end loop;
    exit when not exists (select 1 from tickets where short_code = code);
  end loop;
  return code;
end $$;

-- Cantidad retenida por reservas vigentes (hold de 10 min / pago pendiente)
create or replace function tier_held_qty(p_tier uuid) returns int
language sql stable as $$
  select coalesce(sum(oi.quantity), 0)::int
  from order_items oi join orders o on o.id = oi.order_id
  where oi.tier_id = p_tier
    and o.payment_status in ('RESERVED','PENDING_MP')
    and o.expires_at > now()
$$;

-- Aforo comprometido: tickets emitidos no anulados + reservas vigentes
create or replace function event_committed_qty(p_event uuid) returns int
language sql stable as $$
  select (select count(*) from tickets where event_id = p_event and status <> 'REVOKED')::int
       + (select coalesce(sum(oi.quantity), 0)
          from order_items oi join orders o on o.id = oi.order_id
          where o.event_id = p_event
            and o.payment_status in ('RESERVED','PENDING_MP')
            and o.expires_at > now())::int
$$;

-- Disponibilidad pública por lote
create or replace view tier_availability as
  select t.*,
         greatest(t.total_stock - t.sold_count - tier_held_qty(t.id), 0) as available,
         tier_held_qty(t.id) as held
  from ticket_tiers t;

-- 1) Reserva temporal (stock hold 10 min) -------------------------------
create or replace function reserve_order(p_event_id uuid, p_items jsonb)
returns table (hold_token text, expires_at timestamptz, total_amount numeric)
language plpgsql as $$
declare
  ev events%rowtype;
  t ticket_tiers%rowtype;
  it record;
  v_order uuid; v_token text; v_exp timestamptz; v_total numeric := 0; v_qty int := 0; v_avail int;
begin
  -- limpieza oportunista de holds vencidos
  update orders o set payment_status = 'EXPIRED'
   where o.payment_status = 'RESERVED' and o.expires_at < now();

  select * into ev from events where id = p_event_id for update;  -- serializa por evento
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if ev.campaign_mode <> 'VENTA_ACTIVA' then raise exception 'SALES_CLOSED'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;

  v_exp := now() + interval '10 minutes';
  insert into orders (event_id, payment_status, expires_at)
       values (p_event_id, 'RESERVED', v_exp)
    returning id, public_access_token into v_order, v_token;

  for it in
    select (e->>'tier_id')::uuid as tier_id, sum((e->>'quantity')::int)::int as qty
      from jsonb_array_elements(p_items) e
     group by 1 order by 1
  loop
    if it.qty is null or it.qty <= 0 then raise exception 'INVALID_QTY'; end if;
    select * into t from ticket_tiers where id = it.tier_id and event_id = p_event_id for update;
    if not found then raise exception 'TIER_NOT_FOUND'; end if;
    if not t.is_active then raise exception 'TIER_INACTIVE'; end if;
    if it.qty > t.max_per_order then raise exception 'MAX_PER_ORDER'; end if;
    v_avail := t.total_stock - t.sold_count - tier_held_qty(t.id);
    if it.qty > v_avail then raise exception 'INSUFFICIENT_STOCK'; end if;
    insert into order_items (order_id, tier_id, quantity, unit_price) values (v_order, t.id, it.qty, t.price);
    v_total := v_total + t.price * it.qty;
    v_qty := v_qty + it.qty;
  end loop;

  if v_qty > 10 then raise exception 'MAX_PER_ORDER'; end if;
  if event_committed_qty(p_event_id) > ev.total_capacity then raise exception 'CAPACITY_EXCEEDED'; end if;

  update orders set total_amount = v_total where id = v_order;
  return query select v_token, v_exp, v_total;
end $$;

-- Liberar hold (el comprador cerró el checkout)
create or replace function release_order(p_hold_token text) returns void
language sql as $$
  update orders set payment_status = 'CANCELLED'
   where public_access_token = p_hold_token and payment_status = 'RESERVED'
$$;

-- 2) Confirmación en modo simulación: emite tickets ----------------------
-- p_attendees: [{name, dni}, ...] para accesos 2..N (null => datos del comprador)
create or replace function confirm_simulated_order(
  p_hold_token text, p_name text, p_email text, p_dni text, p_phone text,
  p_attendees jsonb, p_promo text
) returns text
language plpgsql as $$
declare
  o orders%rowtype; ev events%rowtype; t ticket_tiers%rowtype; it record;
  i int; idx int := 0; a_name text; a_dni text; v_next uuid;
begin
  select * into o from orders where public_access_token = p_hold_token for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.payment_status in ('SIMULATED_PAID','PAID') then return o.public_access_token; end if; -- idempotente
  if o.payment_status <> 'RESERVED' or o.expires_at < now() then raise exception 'HOLD_EXPIRED'; end if;

  select * into ev from events where id = o.event_id for update;
  if ev.campaign_mode <> 'VENTA_ACTIVA' then raise exception 'SALES_CLOSED'; end if;

  for it in select oi.tier_id, oi.quantity from order_items oi where oi.order_id = o.id order by oi.tier_id loop
    select * into t from ticket_tiers where id = it.tier_id for update;
    -- el hold ya garantizó el stock; el CHECK sold_count <= total_stock es la red final
    update ticket_tiers set sold_count = sold_count + it.quantity where id = t.id;

    for i in 1..it.quantity loop
      idx := idx + 1;
      a_name := nullif(trim(p_attendees -> (idx - 2) ->> 'name'), '');
      a_dni  := nullif(trim(p_attendees -> (idx - 2) ->> 'dni'), '');
      if idx = 1 or a_name is null or a_dni is null then a_name := p_name; a_dni := p_dni; end if;
      insert into tickets (order_id, event_id, tier_id, category_label, is_vip, qr_token, short_code, attendee_name, attendee_dni)
      values (o.id, o.event_id, t.id, t.name, t.is_vip,
              'NODO-' || encode(gen_random_bytes(16), 'hex'), nodo_short_code(), a_name, a_dni);
    end loop;

    -- activación en cascada del siguiente lote general
    if t.sold_count + it.quantity >= t.total_stock and t.auto_activate_next then
      select id into v_next from ticket_tiers
       where event_id = t.event_id and not is_vip and not is_active and sort_order > t.sort_order
       order by sort_order limit 1;
      if v_next is not null then update ticket_tiers set is_active = true where id = v_next; end if;
    end if;
  end loop;

  update orders set buyer_name = p_name, buyer_email = lower(p_email), buyer_dni = p_dni,
         buyer_phone = p_phone, promo_code = nullif(trim(p_promo), ''),
         payment_status = 'SIMULATED_PAID', expires_at = null
   where id = o.id;
  return o.public_access_token;
end $$;

-- 3) Cortesías ($0, descuentan aforo global, no tocan stock de lotes) ---
create or replace function issue_courtesy_tickets(
  p_event_id uuid, p_category text, p_name text, p_dni text, p_email text, p_phone text, p_quantity int
) returns text
language plpgsql as $$
declare ev events%rowtype; v_order uuid; v_token text; i int;
begin
  if p_category not in ('CORTESÍA GENERAL','CORTESÍA VIP','PRENSA / STAFF') then raise exception 'INVALID_CATEGORY'; end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 20 then raise exception 'INVALID_QTY'; end if;
  select * into ev from events where id = p_event_id for update;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if event_committed_qty(p_event_id) + p_quantity > ev.total_capacity then raise exception 'CAPACITY_EXCEEDED'; end if;

  insert into orders (event_id, buyer_name, buyer_email, buyer_dni, buyer_phone, order_type, total_amount, payment_status)
  values (p_event_id, p_name, lower(coalesce(nullif(trim(p_email), ''), 'sin-email@cortesia.nodo')), p_dni, p_phone, 'COURTESY', 0, 'PAID')
  returning id, public_access_token into v_order, v_token;

  for i in 1..p_quantity loop
    insert into tickets (order_id, event_id, tier_id, category_label, is_vip, is_courtesy, qr_token, short_code, attendee_name, attendee_dni)
    values (v_order, p_event_id, null, p_category, p_category = 'CORTESÍA VIP', true,
            'NODO-' || encode(gen_random_bytes(16), 'hex'), nodo_short_code(), p_name, p_dni);
  end loop;
  return v_token;
end $$;

-- 4) Check-in atómico ----------------------------------------------------
create or replace function validate_and_checkin_ticket(p_event_id uuid, p_identifier text, p_by text)
returns jsonb
language plpgsql as $$
declare tk tickets%rowtype; v_id text := trim(coalesce(p_identifier, ''));
begin
  select * into tk from tickets
   where qr_token = v_id or short_code = upper(v_id)
   for update;
  if not found then return jsonb_build_object('result', 'INVALID'); end if;

  if tk.event_id <> p_event_id then
    return jsonb_build_object('result', 'WRONG_EVENT', 'short_code', tk.short_code);
  end if;
  if tk.status = 'REVOKED' then
    return jsonb_build_object('result', 'REVOKED', 'short_code', tk.short_code,
      'attendee_name', tk.attendee_name, 'attendee_dni', tk.attendee_dni);
  end if;
  if tk.status = 'USED' then
    return jsonb_build_object('result', 'ALREADY_USED', 'checked_in_at', tk.checked_in_at,
      'short_code', tk.short_code, 'attendee_name', tk.attendee_name, 'attendee_dni', tk.attendee_dni,
      'category_label', tk.category_label, 'is_vip', tk.is_vip, 'is_courtesy', tk.is_courtesy);
  end if;

  update tickets set status = 'USED', checked_in_at = now(), checked_in_by = p_by where id = tk.id;
  return jsonb_build_object('result', 'OK', 'checked_in_at', now(),
    'short_code', tk.short_code, 'attendee_name', tk.attendee_name, 'attendee_dni', tk.attendee_dni,
    'category_label', tk.category_label, 'is_vip', tk.is_vip, 'is_courtesy', tk.is_courtesy);
end $$;

-- 5) Anular ticket (opcional: devolver cupo al lote) --------------------
create or replace function revoke_ticket(p_ticket_id uuid, p_return_stock boolean) returns void
language plpgsql as $$
declare tk tickets%rowtype;
begin
  select * into tk from tickets where id = p_ticket_id for update;
  if not found or tk.status = 'REVOKED' then return; end if;
  update tickets set status = 'REVOKED', revoked_at = now() where id = tk.id;
  if p_return_stock and tk.tier_id is not null and not tk.is_courtesy then
    update ticket_tiers set sold_count = greatest(sold_count - 1, 0) where id = tk.tier_id;
  end if;
end $$;

-- 6) Reset de datos de prueba --------------------------------------------
-- Borra todo lo emitido en simulación (incluye cortesías). Conserva solo
-- órdenes PAID de compra real (Mercado Pago, Fase 2).
create or replace function reset_simulation_data() returns void
language plpgsql as $$
begin
  delete from orders where not (payment_status = 'PAID' and order_type = 'PURCHASE');
  update ticket_tiers t set sold_count = (
    select count(*) from tickets k where k.tier_id = t.id and k.status <> 'REVOKED'
  );
end $$;

-- Rate limit simple por ventana fija
create or replace function hit_rate_limit(p_key text, p_window_seconds int, p_max int) returns boolean
language plpgsql as $$
declare r rate_limits%rowtype;
begin
  insert into rate_limits (key, window_start, hits) values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rate_limits.hits + 1 end,
    window_start = case when rate_limits.window_start < now() - make_interval(secs => p_window_seconds) then now() else rate_limits.window_start end
  returning * into r;
  return r.hits <= p_max;  -- true = permitido
end $$;

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists trg_events_updated on events;
create trigger trg_events_updated before update on events for each row execute function touch_updated_at();
