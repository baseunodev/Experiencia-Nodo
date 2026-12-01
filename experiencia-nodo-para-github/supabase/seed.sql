-- =====================================================================
-- SEED DE PRUEBA (editable desde /admin). Todos los valores son
-- REFERENCIALES: fecha, venue, aforo, precios y costos NO están decididos.
-- =====================================================================
do $$
declare ev uuid; l1 uuid; l2 uuid; vip uuid; tok text; i int;
begin
  if exists (select 1 from events where slug = 'nodo-central-01') then
    raise notice 'Seed ya aplicado'; return;
  end if;

  insert into events (slug, format, title, subtitle, tagline, city, event_date, doors_open_label,
    venue_name, venue_address, hide_venue_publicly, total_capacity, campaign_mode, ticker_text,
    show_foliage_texture, description, faq_json,
    cost_venue, cost_production, cost_marketing, cost_operations, costs_are_reference, is_featured)
  values ('nodo-central-01', 'NODO_CENTRAL', 'NODO CENTRAL', 'EDICIÓN I · LANZAMIENTO', 'DONDE TODO CONVERGE',
    'Corrientes Capital',
    -- fecha de prueba: +45 días, 23:30 hora Argentina
    (date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') + interval '45 days 23 hours 30 minutes')
      at time zone 'America/Argentina/Buenos_Aires',
    '23:30 HS', 'Circuito Mola (Ref. editable)', null, true, 500, 'VENTA_ACTIVA',
    'NODO CENTRAL · EDICIÓN I — EARLY ACCESS HABILITADO', true,
    'Un ritual contemporáneo donde música, personas y energía convergen en un mismo punto. Arquitectura visual, luz cálida puntual y una puesta diseñada para el espacio.',
    jsonb_build_array(
      jsonb_build_object('q','¿Cuál es la edad mínima?','a','El ingreso es exclusivo para mayores de 18 años. Presentá tu DNI físico o la credencial digital de Mi Argentina junto con tu pase.'),
      jsonb_build_object('q','¿Cómo funciona el QR único?','a','Cada acceso tiene un QR personal e intransferible que se valida una sola vez en puerta. Descargalo en tu galería antes de salir: también podés ingresar con tu código corto ND-XXXX.'),
      jsonb_build_object('q','¿Cuál es la política de ingreso y horarios?','a','El horario de apertura de puertas figura en tu pase. La organización se reserva el derecho de admisión y permanencia.'),
      jsonb_build_object('q','¿Habrá registro fotográfico o audiovisual?','a','Sí. Durante la experiencia se realizan fotografías y filmaciones que pueden usarse en comunicaciones de Experiencia NODO.')
    ),
    800000, 2500000, 450000, 450000, true, true)
  returning id into ev;

  insert into ticket_tiers (event_id, name, description, price, total_stock, max_per_order, is_vip, is_active, auto_activate_next, sort_order)
    values (ev, 'EARLY ACCESS · LOTE 1', 'Primer lote de lanzamiento. Precio preferencial.', 12000, 120, 4, false, true, true, 1)
    returning id into l1;
  insert into ticket_tiers (event_id, name, description, price, total_stock, max_per_order, is_vip, is_active, auto_activate_next, sort_order)
    values (ev, 'GENERAL · LOTE 2', 'Se habilita automáticamente al agotarse el Lote 1.', 16000, 340, 4, false, false, true, 2)
    returning id into l2;
  insert into ticket_tiers (event_id, name, description, benefits, price, total_stock, max_per_order, is_vip, is_active, auto_activate_next, sort_order)
    values (ev, 'VIP · ACCESO LIMITADO', 'Cupo reducido junto a cabina.',
      '["Sector preferencial junto a cabina","Ingreso ágil","Pulsera dedicada"]'::jsonb,
      28000, 40, 2, true, true, false, 3)
    returning id into vip;

  -- Ventas de prueba: 96 en Lote 1 (24 órdenes x4) y 10 VIP (5 x2)
  for i in 1..24 loop
    select hold_token into tok from reserve_order(ev, jsonb_build_array(jsonb_build_object('tier_id', l1, 'quantity', 4)));
    perform confirm_simulated_order(tok, 'Asistente Prueba ' || lpad(i::text, 3, '0'),
      'prueba' || lpad(i::text, 3, '0') || '@ejemplo.test', null, null,
      jsonb_build_array(jsonb_build_object('name', 'Acompañante ' || i || '-2'),
                        jsonb_build_object('name', 'Acompañante ' || i || '-3'),
                        jsonb_build_object('name', 'Acompañante ' || i || '-4')), null);
  end loop;
  for i in 1..5 loop
    select hold_token into tok from reserve_order(ev, jsonb_build_array(jsonb_build_object('tier_id', vip, 'quantity', 2)));
    perform confirm_simulated_order(tok, 'Invitado VIP Prueba ' || lpad(i::text, 2, '0'),
      'vip' || lpad(i::text, 2, '0') || '@ejemplo.test', null, null,
      jsonb_build_array(jsonb_build_object('name', 'Acompañante VIP ' || i)), null);
  end loop;
end $$;
