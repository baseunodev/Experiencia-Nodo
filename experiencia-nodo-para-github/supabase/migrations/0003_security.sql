-- =====================================================================
-- Seguridad: RLS en todas las tablas. La app accede SOLO desde el
-- servidor (conexión directa a Postgres / service role), que ignora RLS.
-- Público (anon) sólo puede leer la vista sin costos y los lotes.
-- =====================================================================
alter table events enable row level security;
alter table ticket_tiers enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table tickets enable row level security;
alter table waitlist_leads enable row level security;
alter table rate_limits enable row level security;

do $$
declare fn text;
begin
  -- Ninguna RPC sensible expuesta vía PostgREST
  foreach fn in array array[
    'reserve_order(uuid,jsonb)', 'release_order(text)',
    'confirm_simulated_order(text,text,text,text,text,jsonb,text)',
    'issue_courtesy_tickets(uuid,text,text,text,text,text,integer)',
    'validate_and_checkin_ticket(uuid,text,text)', 'revoke_ticket(uuid,boolean)',
    'reset_simulation_data()', 'hit_rate_limit(text,integer,integer)', 'nodo_short_code()',
    'tier_held_qty(uuid)', 'event_committed_qty(uuid)'
  ] loop
    execute format('revoke all on function %s from public', fn);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on function %s from anon, authenticated', fn);
    end if;
  end loop;

  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on all tables in schema public from anon, authenticated;
    grant select on public_events to anon, authenticated;
    grant select on ticket_tiers to anon, authenticated;
    drop policy if exists "tiers_public_read" on ticket_tiers;
    create policy "tiers_public_read" on ticket_tiers for select to anon, authenticated using (true);
  end if;
end $$;
