-- Video/imagen de fondo del Hero (opcional, editable desde /admin)
alter table events add column if not exists hero_video_url text;
alter table events add column if not exists hero_image_url text;

create or replace view public_events as
  select id, slug, format, title, subtitle, tagline, city, event_date, date_to_confirm,
         doors_open_label,
         case when hide_venue_publicly then null else venue_name end as venue_name,
         case when hide_venue_publicly then null else venue_address end as venue_address,
         hide_venue_publicly, total_capacity, campaign_mode, sales_open_at, ticker_text,
         show_foliage_texture, promo_field_enabled, description, recap_url, faq_json, is_featured,
         hero_video_url, hero_image_url
  from events;
