import "server-only";
import { getFeaturedEvent, getPublicTiers } from "./data";
import { formatARS, formatEventDate, formatEventTime } from "./format";
import type { PublicEvent, PublicTier } from "./types";
import type { Featured } from "@/components/tq/nav";

export function minPrice(tiers: PublicTier[]): number | null {
  const p = tiers.filter((t) => t.state === "ACTIVE" && t.price !== null).map((t) => t.price as number);
  return p.length ? Math.min(...p) : null;
}

export function toFeatured(e: PublicEvent, tiers: PublicTier[]): Featured {
  const mp = minPrice(tiers);
  return {
    slug: e.slug,
    title: e.title,
    sub: e.subtitle ?? "",
    dateLabel: e.date_to_confirm ? "Fecha a confirmar" : `${formatEventDate(e.event_date)} · ${formatEventTime(e.event_date)}`,
    priceLabel: mp !== null ? formatARS(mp) : null,
  };
}

/** Evento destacado + lotes, para la barra superior y la Home. */
export async function loadFeatured() {
  const event = await getFeaturedEvent();
  const tiers = event && event.campaign_mode === "VENTA_ACTIVA" ? await getPublicTiers(event.id) : [];
  return { event, tiers, featured: event ? toFeatured(event, tiers) : null };
}
