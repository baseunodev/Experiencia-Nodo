import "server-only";
import { sql } from "./db";
import { DEMO, demoEvent } from "./demo";
import { demoTickets, demoOrderToken, DEMO_EVENT_ADMIN, DEMO_TIERS_ADMIN } from "./demo-staff";
import { isUuid } from "./checkin";
import { normName } from "./orders";
import type { CampaignMode, EventFormat, FaqItem } from "./types";

/** Fase 3 · Lecturas del panel /admin (solo servidor, solo rol ADMIN). */

export type AdminEventListItem = { id: string; title: string; subtitle: string | null; format: EventFormat; event_date: string; campaign_mode: CampaignMode; is_featured: boolean };

export type AdminEvent = {
  id: string; slug: string; format: EventFormat; title: string; subtitle: string | null; tagline: string; city: string;
  event_date: string; date_to_confirm: boolean; doors_open_label: string | null; venue_name: string; venue_address: string | null;
  hide_venue_publicly: boolean; total_capacity: number; campaign_mode: CampaignMode; sales_open_at: string | null;
  ticker_text: string | null; show_foliage_texture: boolean; promo_field_enabled: boolean; description: string | null;
  recap_url: string | null; faq_json: FaqItem[]; hero_video_url: string | null; hero_image_url: string | null; is_featured: boolean;
  cost_venue: number; cost_production: number; cost_marketing: number; cost_operations: number; costs_are_reference: boolean;
};

export type AdminTier = {
  id: string; name: string; description: string | null; benefits: string[]; price: number; total_stock: number; sold_count: number;
  held: number; available: number; max_per_order: number; is_vip: boolean; is_active: boolean; auto_activate_next: boolean;
  show_price_when_upcoming: boolean; sort_order: number; revenue: number;
};

export type Summary = {
  capacity: number; sold: number; courtesies: number; revenue: number; avgTicket: number; issued: number; inside: number;
  committed: number; totalCost: number; generalPrice: number | null;
};

export type AttendeeRow = {
  id: string; short_code: string; attendee_name: string; buyer_name: string; buyer_email: string; category_label: string;
  is_vip: boolean; is_courtesy: boolean; status: "VALID" | "USED" | "REVOKED"; checked_in_at: string | null;
  created_at: string; order_token: string | null; order_ref: number | null;
};

export type WaitlistRow = { full_name: string; email: string; phone: string | null; target_format: string; event_title: string | null; created_at: string };

const iso = (d: Date | string | null) => (d ? new Date(d).toISOString() : null);

export async function listEvents(): Promise<AdminEventListItem[]> {
  if (DEMO) {
    const e = demoEvent();
    return [{ id: e.id, title: e.title, subtitle: e.subtitle, format: e.format, event_date: e.event_date, campaign_mode: e.campaign_mode, is_featured: true }];
  }
  const rows = await sql<(Omit<AdminEventListItem, "event_date"> & { event_date: Date })[]>`
    select id, title, subtitle, format, event_date, campaign_mode, is_featured from events
     order by (campaign_mode = 'ARCHIVO'), is_featured desc, event_date asc`;
  return rows.map((r) => ({ ...r, event_date: iso(r.event_date)! }));
}

/** Evento elegido en el selector (?e=) o el destacado. */
export async function pickEvent(e: string | undefined): Promise<{ events: AdminEventListItem[]; current: AdminEventListItem | null }> {
  const events = await listEvents();
  const current = events.find((x) => x.id === e) ?? events[0] ?? null;
  return { events, current };
}

export async function getAdminEvent(id: string): Promise<AdminEvent | null> {
  if (DEMO) {
    const e = demoEvent();
    if (id !== e.id) return null;
    return { ...e, venue_name: e.venue_name ?? "", ...DEMO_EVENT_ADMIN };
  }
  if (!isUuid(id)) return null;
  const [r] = await sql`select * from events where id = ${id}::uuid`;
  if (!r) return null;
  const n = (v: unknown) => Number(v ?? 0);
  return {
    ...(r as unknown as AdminEvent),
    event_date: iso(r.event_date)!, sales_open_at: iso(r.sales_open_at),
    faq_json: Array.isArray(r.faq_json) ? r.faq_json : [],
    cost_venue: n(r.cost_venue), cost_production: n(r.cost_production), cost_marketing: n(r.cost_marketing), cost_operations: n(r.cost_operations),
  };
}

export async function getAdminTiers(eventId: string): Promise<AdminTier[]> {
  if (DEMO) {
    if (eventId !== demoEvent().id) return [];
    return DEMO_TIERS_ADMIN.map((t) => ({ ...t, held: 0, available: t.total_stock - t.sold_count, revenue: t.sold_count * t.price }));
  }
  if (!isUuid(eventId)) return [];
  const rows = await sql`
    select t.id, t.name, t.description, t.benefits, t.price, t.total_stock, t.sold_count, t.held, t.available, t.max_per_order,
           t.is_vip, t.is_active, t.auto_activate_next, t.show_price_when_upcoming, t.sort_order,
           coalesce((select sum(oi.quantity * oi.unit_price) from order_items oi join orders o on o.id = oi.order_id
                      where oi.tier_id = t.id and o.payment_status in ('SIMULATED_PAID','PAID')), 0) as revenue
      from tier_availability t where t.event_id = ${eventId}::uuid order by t.sort_order, t.created_at`;
  return rows.map((t) => ({
    id: t.id, name: t.name, description: t.description, benefits: Array.isArray(t.benefits) ? t.benefits : [],
    price: Number(t.price), total_stock: t.total_stock, sold_count: t.sold_count, held: Number(t.held), available: Number(t.available),
    max_per_order: t.max_per_order, is_vip: t.is_vip, is_active: t.is_active, auto_activate_next: t.auto_activate_next,
    show_price_when_upcoming: t.show_price_when_upcoming, sort_order: t.sort_order, revenue: Number(t.revenue),
  }));
}

export async function getSummary(eventId: string, tiers: AdminTier[], ev: AdminEvent): Promise<Summary> {
  const totalCost = ev.cost_venue + ev.cost_production + ev.cost_marketing + ev.cost_operations;
  const general = tiers.find((t) => t.is_active && !t.is_vip && t.available > 0) ?? tiers.find((t) => !t.is_vip) ?? null;
  if (DEMO) {
    const tk = demoTickets();
    const revenue = tk.reduce((a, t) => a + t.unit_price, 0);
    return { capacity: ev.total_capacity, sold: tk.length, courtesies: 0, revenue, avgTicket: tk.length ? revenue / tk.length : 0, issued: tk.length, inside: 0, committed: tk.length, totalCost, generalPrice: general?.price ?? null };
  }
  const [r] = await sql<{ sold: number; courtesies: number; revenue: string; inside: number; issued: number; committed: number }[]>`
    select
      (select count(*) from tickets where event_id = ${eventId}::uuid and status <> 'REVOKED' and not is_courtesy)::int as sold,
      (select count(*) from tickets where event_id = ${eventId}::uuid and status <> 'REVOKED' and is_courtesy)::int as courtesies,
      (select coalesce(sum(total_amount), 0) from orders where event_id = ${eventId}::uuid
          and order_type = 'PURCHASE' and payment_status in ('SIMULATED_PAID','PAID')) as revenue,
      (select count(*) from tickets where event_id = ${eventId}::uuid and status = 'USED')::int as inside,
      (select count(*) from tickets where event_id = ${eventId}::uuid and status <> 'REVOKED')::int as issued,
      event_committed_qty(${eventId}::uuid) as committed`;
  const revenue = Number(r.revenue);
  return { capacity: ev.total_capacity, sold: r.sold, courtesies: r.courtesies, revenue, avgTicket: r.sold ? revenue / r.sold : 0, issued: r.issued, inside: r.inside, committed: r.committed, totalCost, generalPrice: general?.price ?? null };
}

/** Órdenes / asistentes: busca por nombre, email o código ND-XXXX. */
export async function searchAttendees(eventId: string, q: string): Promise<AttendeeRow[]> {
  const term = q.trim().slice(0, 80);
  if (DEMO) {
    if (eventId !== demoEvent().id) return [];
    const n = normName(term);
    return demoTickets()
      .filter((t) => !term || normName(t.attendee_name).includes(n) || t.buyer_email.includes(term.toLowerCase()) || t.short_code === term.toUpperCase())
      .slice().reverse().slice(0, 100)
      .map((t) => ({ id: t.id, short_code: t.short_code, attendee_name: t.attendee_name, buyer_name: t.buyer_name, buyer_email: t.buyer_email, category_label: t.category_label, is_vip: t.is_vip, is_courtesy: t.is_courtesy, status: "VALID", checked_in_at: null, created_at: t.created_at, order_token: null, order_ref: t.order }));
  }
  if (!isUuid(eventId)) return [];
  const like = "%" + normName(term).replace(/[%_\\]/g, "") + "%";
  const rows = await sql`
    select k.id, k.short_code, k.attendee_name, o.buyer_name, o.buyer_email, k.category_label, k.is_vip, k.is_courtesy,
           k.status, k.checked_in_at, k.created_at, o.public_access_token as order_token
      from tickets k join orders o on o.id = k.order_id
     where k.event_id = ${eventId}::uuid
       and (${term} = ''
            or k.short_code = upper(${term})
            or lower(o.buyer_email) like ${"%" + term.toLowerCase().replace(/[%_\\]/g, "") + "%"}
            or regexp_replace(translate(lower(k.attendee_name), 'áéíóúüñàèìòù', 'aeiouunaeiou'), '\\s+', ' ', 'g') like ${like}
            or regexp_replace(translate(lower(o.buyer_name), 'áéíóúüñàèìòù', 'aeiouunaeiou'), '\\s+', ' ', 'g') like ${like})
     order by k.created_at desc limit 100`;
  return rows.map((r) => ({
    id: r.id, short_code: r.short_code, attendee_name: r.attendee_name, buyer_name: r.buyer_name ?? "", buyer_email: r.buyer_email ?? "",
    category_label: r.category_label, is_vip: r.is_vip, is_courtesy: r.is_courtesy, status: r.status,
    checked_in_at: iso(r.checked_in_at), created_at: iso(r.created_at)!, order_token: r.order_token, order_ref: null,
  }));
}

export async function demoPassLink(orderRef: number): Promise<string | null> {
  const t = await demoOrderToken(orderRef);
  return t ? `/acceso/${t}` : null;
}

export async function listWaitlist(): Promise<WaitlistRow[]> {
  if (DEMO) return [];
  const rows = await sql`
    select w.full_name, w.email, w.phone, w.target_format, e.title as event_title, w.created_at
      from waitlist_leads w left join events e on e.id = w.event_id
     order by w.created_at desc limit 1000`;
  return rows.map((r) => ({ full_name: r.full_name, email: r.email, phone: r.phone, target_format: r.target_format, event_title: r.event_title, created_at: iso(r.created_at)! }));
}

export async function allAttendees(eventId: string): Promise<AttendeeRow[]> {
  if (DEMO) return searchAttendees(eventId, "");
  if (!isUuid(eventId)) return [];
  const rows = await sql`
    select k.id, k.short_code, k.attendee_name, o.buyer_name, o.buyer_email, k.category_label, k.is_vip, k.is_courtesy,
           k.status, k.checked_in_at, k.created_at
      from tickets k join orders o on o.id = k.order_id
     where k.event_id = ${eventId}::uuid order by k.created_at`;
  return rows.map((r) => ({ ...(r as unknown as AttendeeRow), checked_in_at: iso(r.checked_in_at), created_at: iso(r.created_at)!, order_token: null, order_ref: null }));
}

export type AuditRow = { at: string; staff_name: string; role: string; action: string };
export async function recentAudit(): Promise<AuditRow[]> {
  if (DEMO) return [];
  const rows = await sql`select at, staff_name, role, action from staff_audit order by at desc limit 15`;
  return rows.map((r) => ({ at: iso(r.at)!, staff_name: r.staff_name, role: r.role, action: r.action }));
}
