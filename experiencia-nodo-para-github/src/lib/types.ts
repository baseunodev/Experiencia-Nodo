export type EventFormat = "NODO_CENTRAL" | "NODO_HOUSE" | "UMBRAL";
export type CampaignMode = "MISTERIO" | "REVELACION" | "VENTA_ACTIVA" | "AGOTADO" | "ARCHIVO";

export type FaqItem = { q: string; a: string };

export type PublicEvent = {
  id: string;
  slug: string;
  format: EventFormat;
  title: string;
  subtitle: string | null;
  tagline: string;
  city: string;
  event_date: string;
  date_to_confirm: boolean;
  doors_open_label: string | null;
  venue_name: string | null; // null => "Locación a confirmar"
  venue_address: string | null;
  hide_venue_publicly: boolean;
  campaign_mode: CampaignMode;
  sales_open_at: string | null;
  ticker_text: string | null;
  show_foliage_texture: boolean;
  promo_field_enabled: boolean;
  description: string | null;
  recap_url: string | null;
  faq_json: FaqItem[];
  hero_video_url: string | null;
  hero_image_url: string | null;
};

export type TierState = "ACTIVE" | "SOLD_OUT" | "UPCOMING" | "PAUSED";

export type PublicTier = {
  id: string;
  name: string;
  description: string | null;
  benefits: string[];
  price: number | null; // null si está oculto (UPCOMING sin precio visible)
  is_vip: boolean;
  state: TierState;
  low_stock: boolean;     // <= 25% disponible
  max_selectable: number; // min(max_per_order, disponible)
};
