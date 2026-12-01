import "server-only";
import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { sql } from "./db";
import { DEMO, demoEvent, demoTiers } from "./demo";
import { getEventById } from "./data";
import type { PublicEvent } from "./types";

/**
 * Fase 2 · Compra simulada.
 * Con base: usa las RPC atómicas (reserve_order / confirm_simulated_order).
 * Modo demo (sin DATABASE_URL): tokens firmados sin estado, solo para recorrer el flujo.
 */

export type CartItem = { tier_id: string; quantity: number };
export type Buyer = { name: string; email: string; phone?: string | null; attendees: { name: string }[] };
export type CheckoutItem = { tier_id: string; name: string; is_vip: boolean; quantity: number; unit_price: number };
export type Checkout = {
  token: string; status: "RESERVED" | "EXPIRED" | "CANCELLED" | "PAID";
  expiresAt: string | null; total: number; items: CheckoutItem[]; event: PublicEvent;
};
export type Pass = { short_code: string; qr_token: string; category_label: string; is_vip: boolean; attendee_name: string; status: "VALID" | "USED" | "REVOKED" };
export type OrderPasses = { token: string; event: PublicEvent; buyer_name: string; total: number; created_at: string; passes: Pass[] };
export type OrderSummary = { token: string; title: string; subtitle: string | null; event_date: string; count: number };

export class CheckoutError extends Error {
  constructor(public code: string) { super(code); }
}

const KNOWN = ["ATTENDEES_REQUIRED", "EVENT_NOT_FOUND", "SALES_CLOSED", "EMPTY_CART", "INVALID_QTY", "TIER_NOT_FOUND", "TIER_INACTIVE", "MAX_PER_ORDER", "INSUFFICIENT_STOCK", "CAPACITY_EXCEEDED", "ORDER_NOT_FOUND", "HOLD_EXPIRED"];
function toCheckoutError(e: unknown): never {
  const msg = e instanceof Error ? e.message : String(e);
  const code = KNOWN.find((k) => msg.includes(k));
  if (code) throw new CheckoutError(code);
  throw e;
}

const HEX_TOKEN = /^[a-f0-9]{32}$/;
/** Normaliza nombres para comparar: minúsculas, sin tildes, espacios simples. */
export const normName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

// ----------------------------------------------------------------- demo
const demoKey = () => new TextEncoder().encode(process.env.AUTH_SESSION_SECRET || "nodo-demo-solo-pruebas-no-usar-en-produccion");
const sign = (payload: Record<string, unknown>) => new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().sign(demoKey());
async function verify<T>(token: string, kind: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, demoKey());
    return payload.k === kind ? (payload as T) : null;
  } catch { return null; }
}
const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const shortCode = () => "ND-" + Array.from(randomBytes(4), (b) => ALPH[b % ALPH.length]).join("");

type DemoHold = { k: "hold"; ev: string; items: { t: string; q: number }[]; x: number };
type DemoOrder = { k: "order"; ev: string; n: string; tot: number; at: string; p: { c: string; v: boolean; n: string; s: string; q: string }[] };

function demoItems(items: { t: string; q: number }[]): CheckoutItem[] {
  const tiers = demoTiers();
  return items.map(({ t, q }) => {
    const tier = tiers.find((x) => x.id === t)!;
    return { tier_id: t, name: tier.name, is_vip: tier.is_vip, quantity: q, unit_price: tier.price ?? 0 };
  });
}

// ----------------------------------------------------------------- API
export async function reserve(eventId: string, items: CartItem[]): Promise<{ token: string; expiresAt: string }> {
  if (DEMO) {
    if (eventId !== demoEvent().id) throw new CheckoutError("EVENT_NOT_FOUND");
    const tiers = demoTiers();
    const merged = new Map<string, number>();
    for (const i of items) merged.set(i.tier_id, (merged.get(i.tier_id) ?? 0) + i.quantity);
    if (!merged.size) throw new CheckoutError("EMPTY_CART");
    let total = 0;
    for (const [id, q] of merged) {
      const t = tiers.find((x) => x.id === id);
      if (!t) throw new CheckoutError("TIER_NOT_FOUND");
      if (t.state !== "ACTIVE") throw new CheckoutError("TIER_INACTIVE");
      if (q > t.max_selectable) throw new CheckoutError("MAX_PER_ORDER");
      total += q;
    }
    if (total > 10) throw new CheckoutError("MAX_PER_ORDER");
    const x = Date.now() + 10 * 60_000;
    const token = await sign({ k: "hold", ev: eventId, items: [...merged].map(([t, q]) => ({ t, q })), x });
    return { token, expiresAt: new Date(x).toISOString() };
  }
  try {
    const [r] = await sql<{ hold_token: string; expires_at: Date }[]>`
      select hold_token, expires_at from reserve_order(${eventId}::uuid, ${sql.json(items)})`;
    return { token: r.hold_token, expiresAt: new Date(r.expires_at).toISOString() };
  } catch (e) { toCheckoutError(e); }
}

export async function getCheckout(token: string): Promise<Checkout | null> {
  if (DEMO) {
    const h = await verify<DemoHold>(token, "hold");
    if (!h) return null;
    const items = demoItems(h.items);
    return {
      token, status: h.x < Date.now() ? "EXPIRED" : "RESERVED", expiresAt: new Date(h.x).toISOString(),
      total: items.reduce((a, i) => a + i.quantity * i.unit_price, 0), items, event: demoEvent(),
    };
  }
  if (!HEX_TOKEN.test(token)) return null;
  const [o] = await sql<{ event_id: string; payment_status: string; expires_at: Date | null; total_amount: string }[]>`
    select event_id, payment_status, expires_at, total_amount from orders
     where public_access_token = ${token} and order_type = 'PURCHASE' limit 1`;
  if (!o) return null;
  const event = await getEventById(o.event_id);
  if (!event) return null;
  const items = await sql<{ tier_id: string; name: string; is_vip: boolean; quantity: number; unit_price: string }[]>`
    select oi.tier_id, t.name, t.is_vip, oi.quantity, oi.unit_price
      from order_items oi join ticket_tiers t on t.id = oi.tier_id
     where oi.order_id = (select id from orders where public_access_token = ${token})
     order by oi.tier_id`; // mismo orden que confirm_simulated_order asigna asistentes
  const paid = o.payment_status === "SIMULATED_PAID" || o.payment_status === "PAID";
  const expired = o.payment_status === "EXPIRED" || (o.payment_status === "RESERVED" && (!o.expires_at || o.expires_at < new Date()));
  return {
    token, event, total: Number(o.total_amount),
    status: paid ? "PAID" : o.payment_status === "CANCELLED" ? "CANCELLED" : expired ? "EXPIRED" : "RESERVED",
    expiresAt: o.expires_at ? new Date(o.expires_at).toISOString() : null,
    items: items.map((i) => ({ ...i, unit_price: Number(i.unit_price) })),
  };
}

/** Confirma el pago simulado y emite los accesos. Devuelve el token del pase. */
export async function confirm(token: string, b: Buyer): Promise<string> {
  // Todos los accesos llevan nombre: el 1 es el comprador, el resto viene en attendees.
  const co = await getCheckout(token);
  if (!co) throw new CheckoutError("ORDER_NOT_FOUND");
  const qty = co.items.reduce((a, i) => a + i.quantity, 0);
  if (!b.name.trim() || b.attendees.length < qty - 1 || b.attendees.slice(0, qty - 1).some((a) => !a.name.trim()))
    throw new CheckoutError("ATTENDEES_REQUIRED");
  if (DEMO) {
    const h = await verify<DemoHold>(token, "hold");
    if (!h) throw new CheckoutError("ORDER_NOT_FOUND");
    if (h.x < Date.now()) throw new CheckoutError("HOLD_EXPIRED");
    const items = demoItems(h.items);
    const p: DemoOrder["p"] = [];
    let idx = 0;
    for (const it of items) for (let i = 0; i < it.quantity; i++) {
      const n = idx === 0 ? b.name.trim() : b.attendees[idx - 1].name.trim();
      p.push({ c: it.name, v: it.is_vip, n, s: shortCode(), q: "NODO-" + randomBytes(16).toString("hex") });
      idx++;
    }
    return sign({ k: "order", ev: h.ev, n: b.name, tot: items.reduce((a, i) => a + i.quantity * i.unit_price, 0), at: new Date().toISOString(), p });
  }
  if (!HEX_TOKEN.test(token)) throw new CheckoutError("ORDER_NOT_FOUND");
  try {
    const [r] = await sql<{ t: string }[]>`
      select confirm_simulated_order(${token}, ${b.name}, ${b.email}, ${null}, ${b.phone ?? null},
        ${sql.json(b.attendees.map((a) => ({ name: a.name.trim() })))}, ${null}) as t`;
    return r.t;
  } catch (e) { toCheckoutError(e); }
}

export async function release(token: string): Promise<void> {
  if (DEMO || !HEX_TOKEN.test(token)) return;
  await sql`select release_order(${token})`;
}

export async function getOrderPasses(token: string): Promise<OrderPasses | null> {
  if (DEMO) {
    const o = await verify<DemoOrder>(token, "order");
    if (!o) return null;
    return {
      token, event: demoEvent(), buyer_name: o.n, total: o.tot, created_at: o.at,
      passes: o.p.map((x) => ({ short_code: x.s, qr_token: x.q, category_label: x.c, is_vip: x.v, attendee_name: x.n, status: "VALID" })),
    };
  }
  if (!HEX_TOKEN.test(token)) return null;
  const [o] = await sql<{ id: string; event_id: string; buyer_name: string; total_amount: string; created_at: Date }[]>`
    select id, event_id, buyer_name, total_amount, created_at from orders
     where public_access_token = ${token} and payment_status in ('SIMULATED_PAID','PAID') limit 1`;
  if (!o) return null;
  const event = await getEventById(o.event_id);
  if (!event) return null;
  const rows = await sql<Pass[]>`
    select short_code, qr_token, category_label, is_vip, attendee_name, status
      from tickets where order_id = ${o.id} order by is_vip desc, created_at, short_code`;
  return {
    token, event, buyer_name: o.buyer_name, total: Number(o.total_amount), created_at: new Date(o.created_at).toISOString(),
    passes: rows.map((r) => ({ ...r })),
  };
}

/** Mis accesos (provisorio): email del comprador + nombre del comprador o de un asistente de esa compra. */
// translate() cubre las tildes y la ñ más comunes del español.
const NAME_SQL = (col: string) => sql.unsafe(`regexp_replace(translate(lower(trim(${col})), 'áéíóúüñàèìòù', 'aeiouunaeiou'), '\\s+', ' ', 'g')`);

export async function findOrders(email: string, name: string): Promise<OrderSummary[]> {
  if (DEMO) return [];
  const n = normName(name);
  const rows = await sql<{ token: string; title: string; subtitle: string | null; event_date: Date; count: number }[]>`
    select o.public_access_token as token, e.title, e.subtitle, e.event_date,
           (select count(*) from tickets k where k.order_id = o.id and k.status <> 'REVOKED')::int as count
      from orders o join public_events e on e.id = o.event_id
     where lower(o.buyer_email) = lower(${email})
       and o.payment_status in ('SIMULATED_PAID','PAID')
       and (${NAME_SQL("o.buyer_name")} = ${n}
            or exists (select 1 from tickets k where k.order_id = o.id and ${NAME_SQL("k.attendee_name")} = ${n}))
     order by e.event_date desc, o.created_at desc limit 20`;
  return rows.map((r) => ({ ...r, event_date: new Date(r.event_date).toISOString() }));
}

export const CHECKOUT_MESSAGES: Record<string, string> = {
  INSUFFICIENT_STOCK: "No quedan suficientes entradas en ese lote. Probá con menos.",
  MAX_PER_ORDER: "Superaste el máximo por compra.",
  TIER_INACTIVE: "Ese lote no está a la venta ahora.",
  TIER_NOT_FOUND: "Ese lote ya no existe.",
  SALES_CLOSED: "La venta está cerrada.",
  CAPACITY_EXCEEDED: "El evento llegó a su capacidad.",
  EMPTY_CART: "Elegí al menos una entrada.",
  INVALID_QTY: "Cantidad inválida.",
  EVENT_NOT_FOUND: "Evento no encontrado.",
  ORDER_NOT_FOUND: "No encontramos tu reserva.",
  HOLD_EXPIRED: "Tu reserva venció. Volvé a elegir tus entradas.",
  ATTENDEES_REQUIRED: "Completá el nombre de cada acceso.",
};
