import "server-only";
import type { PublicEvent, PublicTier } from "./types";

/**
 * MODO DEMO: se activa cuando no hay DATABASE_URL (p. ej. preview en Vercel sin base).
 * Replica el seed de prueba (supabase/seed.sql). Fecha, precios, venue y lotes son
 * valores REFERENCIALES, no decisiones.
 */
export const DEMO = !process.env.DATABASE_URL;

function demoDate(): string {
  // +45 días, 23:30 hora Argentina (UTC-3) => 02:30 UTC del día siguiente
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 46, 2, 30));
  return d.toISOString();
}

export function demoEvent(): PublicEvent {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "nodo-central-01",
    format: "NODO_CENTRAL",
    title: "NODO CENTRAL",
    subtitle: "EDICIÓN I · LANZAMIENTO",
    tagline: "DONDE TODO CONVERGE",
    city: "Corrientes Capital",
    event_date: demoDate(),
    date_to_confirm: false,
    doors_open_label: "23:30 HS",
    venue_name: "Circuito Mola (Ref. editable)",
    venue_address: null,
    hide_venue_publicly: true,
    campaign_mode: "VENTA_ACTIVA",
    sales_open_at: null,
    ticker_text: null,
    show_foliage_texture: false,
    promo_field_enabled: false,
    description: "Un ritual contemporáneo donde música, personas y energía convergen en un mismo punto. Arquitectura visual, luz cálida puntual y una puesta diseñada para el espacio.",
    recap_url: null,
    faq_json: [
      { q: "¿Cuál es la edad mínima?", a: "El ingreso es exclusivo para mayores de 18 años. Presentá tu DNI físico o la credencial digital de Mi Argentina junto con tu pase." },
      { q: "¿Cómo funciona el QR único?", a: "Cada acceso tiene un QR personal e intransferible que se valida una sola vez en puerta. Descargalo en tu galería antes de salir: también podés ingresar con tu código corto ND-XXXX." },
      { q: "¿Cuál es la política de ingreso y horarios?", a: "El horario de apertura de puertas figura en tu pase. La organización se reserva el derecho de admisión y permanencia." },
      { q: "¿Habrá registro fotográfico o audiovisual?", a: "Sí. Durante la experiencia se realizan fotografías y filmaciones que pueden usarse en comunicaciones de Experiencia NODO." },
    ],
    hero_video_url: null,
    hero_image_url: null,
  };
}

export function demoTiers(): PublicTier[] {
  return [
    { id: "demo-l1", name: "EARLY ACCESS · LOTE 1", description: "Primer lote de lanzamiento. Precio preferencial.", benefits: [], price: 12000, is_vip: false, state: "ACTIVE", low_stock: true, max_selectable: 4 },
    { id: "demo-l2", name: "GENERAL · LOTE 2", description: "Se habilita automáticamente al agotarse el Lote 1.", benefits: [], price: 16000, is_vip: false, state: "UPCOMING", low_stock: false, max_selectable: 0 },
    { id: "demo-vip", name: "VIP · ACCESO LIMITADO", description: "Cupo reducido junto a cabina.", benefits: ["Sector preferencial junto a cabina", "Ingreso ágil", "Pulsera dedicada"], price: 28000, is_vip: true, state: "ACTIVE", low_stock: false, max_selectable: 2 },
  ];
}
