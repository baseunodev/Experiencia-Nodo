-- =====================================================================
-- 0005 · Compra sin DNI (decisión 2026-12-01): solo nombre por acceso.
-- El QR único identifica el acceso; el nombre de cada asistente es
-- obligatorio (no se puede comprar completando solo el primero).
-- =====================================================================
alter table tickets alter column attendee_dni drop not null;

alter table orders drop constraint if exists buyer_required_when_issued;
alter table orders add constraint buyer_required_when_issued check (
  payment_status in ('RESERVED','EXPIRED','CANCELLED','PENDING_MP')
  or (buyer_name is not null and buyer_email is not null)
);

-- Misma firma que antes (p_dni queda sin uso, puede ser null).
-- p_attendees: [{name}, ...] para los accesos 2..N, en orden de tier_id. Obligatorio.
create or replace function confirm_simulated_order(
  p_hold_token text, p_name text, p_email text, p_dni text, p_phone text,
  p_attendees jsonb, p_promo text
) returns text
language plpgsql as $$
declare
  o orders%rowtype; ev events%rowtype; t ticket_tiers%rowtype; it record;
  i int; idx int := 0; v_total int; a_name text; v_next uuid;
begin
  select * into o from orders where public_access_token = p_hold_token for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if o.payment_status in ('SIMULATED_PAID','PAID') then return o.public_access_token; end if; -- idempotente
  if o.payment_status <> 'RESERVED' or o.expires_at < now() then raise exception 'HOLD_EXPIRED'; end if;
  if nullif(trim(p_name), '') is null then raise exception 'ATTENDEES_REQUIRED'; end if;

  select coalesce(sum(quantity), 0) into v_total from order_items where order_id = o.id;
  for i in 2..v_total loop
    if nullif(trim(p_attendees -> (i - 2) ->> 'name'), '') is null then raise exception 'ATTENDEES_REQUIRED'; end if;
  end loop;

  select * into ev from events where id = o.event_id for update;
  if ev.campaign_mode <> 'VENTA_ACTIVA' then raise exception 'SALES_CLOSED'; end if;

  for it in select oi.tier_id, oi.quantity from order_items oi where oi.order_id = o.id order by oi.tier_id loop
    select * into t from ticket_tiers where id = it.tier_id for update;
    update ticket_tiers set sold_count = sold_count + it.quantity where id = t.id;

    for i in 1..it.quantity loop
      idx := idx + 1;
      a_name := case when idx = 1 then trim(p_name) else trim(p_attendees -> (idx - 2) ->> 'name') end;
      insert into tickets (order_id, event_id, tier_id, category_label, is_vip, qr_token, short_code, attendee_name, attendee_dni)
      values (o.id, o.event_id, t.id, t.name, t.is_vip,
              'NODO-' || encode(gen_random_bytes(16), 'hex'), nodo_short_code(), a_name, null);
    end loop;

    if t.sold_count + it.quantity >= t.total_stock and t.auto_activate_next then
      select id into v_next from ticket_tiers
       where event_id = t.event_id and not is_vip and not is_active and sort_order > t.sort_order
       order by sort_order limit 1;
      if v_next is not null then update ticket_tiers set is_active = true where id = v_next; end if;
    end if;
  end loop;

  update orders set buyer_name = trim(p_name), buyer_email = lower(p_email), buyer_dni = nullif(trim(p_dni), ''),
         buyer_phone = p_phone, promo_code = nullif(trim(p_promo), ''),
         payment_status = 'SIMULATED_PAID', expires_at = null
   where id = o.id;
  return o.public_access_token;
end $$;

revoke all on function confirm_simulated_order(text,text,text,text,text,jsonb,text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function confirm_simulated_order(text,text,text,text,text,jsonb,text) from anon, authenticated;
  end if;
end $$;
