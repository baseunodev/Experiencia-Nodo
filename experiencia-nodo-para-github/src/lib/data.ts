import "server-only";
import { sql } from "./db";
import { DEMO, demoEvent, demoTiers } from "./demo";
import type { PublicEvent, PublicTier, TierState } from "./types";

const EVENT_COLS = sql`id, slug, format, title, subtitle, tagline, city, event_date, date_to_confirm,
  doors_open_label, venue_name, venue_address, hide_venue_publicly, campaign_mode, sales_open_at,
  ticker_text, show_foliage_texture, promo_field_enabled, description, recap_url, faq_json,
  hero_video_url, hero_image_url`;

function normalize(row: Record<string, unknown>): PublicEvent {
  const e = row as unknown as PublicEvent & { event_date: Date | string; sales_open_at: Date | string | null };
  return {
    ...e,
    event_date: new Date(e.event_date).toISOString(),
    sales_open_at: e.sales_open_at ? new Date(e.sales_open_at).toISOString() : null,
    faq_json: Array.isArray(e.faq_json) ? e.faq_json : [],
  };
}

/** Evento destacado para la Home (nunca uno en ARCHIVO). */
export async function getFeaturedEvent(): Promise<PublicEvent | null> {
  if (DEMO) return demoEvent();
  const rows = await sql`select ${EVENT_COLS} from public_events
    where campaign_mode <> 'ARCHIVO'
    order by is_featured desc, event_date asc limit 1`;
  return rows[0] ? normalize(rows[0]) : null;
}

export async function getEventById(id: string): Promise<PublicEvent | null> {
  if (DEMO) return id === demoEvent().id ? demoEvent() : null;
  const rows = await sql`select ${EVENT_COLS} from public_events where id = ${id}::uuid limit 1`;
  return rows[0] ? normalize(rows[0]) : null;
}

export async function getEventBySlug(slug: string): Promise<PublicEvent | null> {
  if (DEMO) return slug === "nodo-central-01" ? demoEvent() : null;
  const rows = await sql`select ${EVENT_COLS} from public_events where slug = ${slug} limit 1`;
  return rows[0] ? normalize(rows[0]) : null;
}

/** Lote vigente (para el bloque dorado de la Home). */
export function currentTier(tiers: PublicTier[]): PublicTier | null {
  return tiers.find((t) => t.state === "ACTIVE" && !t.is_vip) ?? tiers.find((t) => t.state === "ACTIVE") ?? null;
}

export async function getArchivedEvents(): Promise<PublicEvent[]> {
  if (DEMO) return [];
  const rows = await sql`select ${EVENT_COLS} from public_events
    where campaign_mode = 'ARCHIVO' order by event_date desc limit 12`;
  return rows.map(normalize);
}

type TierRow = {
  id: string; name: string; description: string | null; benefits: unknown; price: string;
  total_stock: number; sold_count: number; available: number; max_per_order: number;
  is_vip: boolean; is_active: boolean; show_price_when_upcoming: boolean;
};

/** Lotes con estado calculado en servidor. No expone stock exacto al público. */
export async function getPublicTiers(eventId: string): Promise<PublicTier[]> {
  if (DEMO) return eventId === demoEvent().id ? demoTiers() : [];
  const rows = await sql<TierRow[]>`select id, name, description, benefits, price, total_stock, sold_count,
      available, max_per_order, is_vip, is_active, show_price_when_upcoming
    from tier_availability where event_id = ${eventId} order by sort_order, created_at`;

  return rows.map((t) => {
    let state: TierState;
    if (t.available <= 0 && t.sold_count > 0) state = "SOLD_OUT";
    else if (!t.is_active) state = t.sold_count === 0 ? "UPCOMING" : "PAUSED";
    else if (t.available <= 0) state = "SOLD_OUT";
    else state = "ACTIVE";
    const price = Number(t.price);
    return {
      id: t.id,
      name: t.name,
      description: t.description,
      benefits: Array.isArray(t.benefits) ? (t.benefits as string[]) : [],
      price: state === "UPCOMING" && !t.show_price_when_upcoming ? null : price,
      is_vip: t.is_vip,
      state,
      low_stock: state === "ACTIVE" && t.total_stock > 0 && t.available / t.total_stock <= 0.25,
      max_selectable: state === "ACTIVE" ? Math.max(0, Math.min(t.max_per_order, t.available)) : 0,
    };
  });
}
