import "server-only";
import { createHash } from "node:crypto";
import { demoEvent } from "./demo";
import { demoQrToken, signDemo, type DemoQr } from "./demo-pass";

/**
 * Datos del panel en MODO DEMO: replica supabase/seed.sql (ventas de PRUEBA,
 * no reales): 24 compras x4 en Lote 1 y 5 compras x2 VIP = 106 accesos.
 * Costos y precios son referenciales, no decisiones.
 */
export type DemoTicket = {
  id: string; order: number; short_code: string; qr_token: string; attendee_name: string;
  buyer_name: string; buyer_email: string; tier_id: string; category_label: string;
  is_vip: boolean; is_courtesy: boolean; unit_price: number; created_at: string;
};

export const DEMO_TIERS_ADMIN = [
  { id: "demo-l1", name: "EARLY ACCESS · LOTE 1", description: "Primer lote de lanzamiento. Precio preferencial.", benefits: [] as string[], price: 12000, total_stock: 120, sold_count: 96, max_per_order: 4, is_vip: false, is_active: true, auto_activate_next: true, show_price_when_upcoming: true, sort_order: 1 },
  { id: "demo-l2", name: "GENERAL · LOTE 2", description: "Se habilita automáticamente al agotarse el Lote 1.", benefits: [] as string[], price: 16000, total_stock: 340, sold_count: 0, max_per_order: 4, is_vip: false, is_active: false, auto_activate_next: true, show_price_when_upcoming: true, sort_order: 2 },
  { id: "demo-vip", name: "VIP · ACCESO LIMITADO", description: "Cupo reducido junto a cabina.", benefits: ["Sector preferencial junto a cabina", "Ingreso ágil", "Pulsera dedicada"], price: 28000, total_stock: 40, sold_count: 10, max_per_order: 2, is_vip: true, is_active: true, auto_activate_next: false, show_price_when_upcoming: true, sort_order: 3 },
];

export const DEMO_EVENT_ADMIN = {
  total_capacity: 500, is_featured: true,
  cost_venue: 800000, cost_production: 2500000, cost_marketing: 450000, cost_operations: 450000,
  costs_are_reference: true,
};

const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function code(seed: string) {
  const h = createHash("sha256").update("nodo-demo-" + seed).digest();
  return "ND-" + Array.from(h.subarray(0, 4), (b) => ALPH[b % ALPH.length]).join("");
}

let cache: DemoTicket[] | null = null;
export function demoTickets(): DemoTicket[] {
  if (cache) return cache;
  const out: DemoTicket[] = [];
  const base = Date.now() - 6 * 86_400_000;
  const l1 = DEMO_TIERS_ADMIN[0], vip = DEMO_TIERS_ADMIN[2];
  const push = (order: number, buyer: string, email: string, names: string[], tier: typeof l1, minutes: number) => {
    names.forEach((n, i) => {
      const s = code(`${order}-${i}`);
      out.push({
        id: `demo-${order}-${i}`, order, short_code: s, qr_token: demoQrToken({ s, n, c: tier.name, v: tier.is_vip }),
        attendee_name: n, buyer_name: buyer, buyer_email: email, tier_id: tier.id, category_label: tier.name,
        is_vip: tier.is_vip, is_courtesy: false, unit_price: tier.price,
        created_at: new Date(base + minutes * 60_000).toISOString(),
      });
    });
  };
  for (let i = 1; i <= 24; i++) {
    const b = `Asistente Prueba ${String(i).padStart(3, "0")}`;
    push(i, b, `prueba${String(i).padStart(3, "0")}@ejemplo.test`, [b, `Acompañante ${i}-2`, `Acompañante ${i}-3`, `Acompañante ${i}-4`], l1, i * 173);
  }
  for (let i = 1; i <= 5; i++) {
    const b = `Invitado VIP Prueba ${String(i).padStart(2, "0")}`;
    push(100 + i, b, `vip${String(i).padStart(2, "0")}@ejemplo.test`, [b, `Acompañante VIP ${i}`], vip, 4200 + i * 211);
  }
  cache = out;
  return out;
}

/** Link al pase de una compra del demo (token firmado, igual que una compra de prueba). */
export async function demoOrderToken(order: number): Promise<string | null> {
  const tk = demoTickets().filter((t) => t.order === order);
  if (!tk.length) return null;
  const p: DemoQr[] = tk.map((t) => ({ s: t.short_code, n: t.attendee_name, c: t.category_label, v: t.is_vip }));
  return signDemo({
    k: "order", ev: demoEvent().id, n: tk[0].buyer_name, tot: tk.reduce((a, t) => a + t.unit_price, 0),
    at: tk[0].created_at, p,
  });
}
