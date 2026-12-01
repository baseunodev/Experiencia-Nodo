import "server-only";
import { sql } from "./db";
import { DEMO, demoEvent } from "./demo";
import { readDemoQr } from "./demo-pass";
import { demoTickets, DEMO_EVENT_ADMIN, DEMO_TIERS_ADMIN } from "./demo-staff";
import { normName } from "./orders";

/**
 * Fase 3 · Puerta. Nunca devuelve precios ni montos.
 * Con base: validate_and_checkin_ticket bloquea el ticket (FOR UPDATE), así dos
 * celulares no aprueban el mismo QR. En demo no hay estado en el servidor: el
 * celular de puerta recuerda los ingresos (ver DoorScanner).
 */
export type ScanResultCode = "OK" | "ALREADY_USED" | "INVALID" | "REVOKED" | "WRONG_EVENT";
export type ScanResult = {
  result: ScanResultCode; short_code?: string; attendee_name?: string; category_label?: string;
  is_vip?: boolean; is_courtesy?: boolean; checked_in_at?: string | null; demo?: boolean;
};
export type DoorTicket = {
  short_code: string; attendee_name: string; category_label: string; is_vip: boolean; is_courtesy: boolean;
  status: "VALID" | "USED" | "REVOKED"; checked_in_at: string | null;
};
export type DoorStats = { capacity: number; issued: number; inside: number; vipIssued: number; vipInside: number; vipStock: number };
export type DoorEvent = { id: string; title: string; subtitle: string | null; event_date: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: string) => UUID.test(v);
const SHORT = /^ND-?([A-HJ-NP-Z2-9]{4})$/i;

export async function doorEvents(): Promise<DoorEvent[]> {
  if (DEMO) { const e = demoEvent(); return [{ id: e.id, title: e.title, subtitle: e.subtitle, event_date: e.event_date }]; }
  const rows = await sql<{ id: string; title: string; subtitle: string | null; event_date: Date }[]>`
    select id, title, subtitle, event_date from events
     where campaign_mode <> 'ARCHIVO' order by is_featured desc, event_date asc limit 20`;
  return rows.map((r) => ({ ...r, event_date: new Date(r.event_date).toISOString() }));
}

function normalizeIdentifier(raw: string): string {
  const v = raw.trim();
  const m = SHORT.exec(v);
  return m ? `ND-${m[1].toUpperCase()}` : v;
}

export async function scanTicket(eventId: string, identifier: string, by: string): Promise<ScanResult> {
  const id = normalizeIdentifier(identifier).slice(0, 400);
  if (!id) return { result: "INVALID" };
  if (DEMO) {
    if (eventId !== demoEvent().id) return { result: "WRONG_EVENT" };
    const q = readDemoQr(id);
    const t = q ? null : demoTickets().find((x) => x.short_code === id);
    if (!q && !t) return { result: "INVALID" };
    return q
      ? { result: "OK", demo: true, short_code: q.s, attendee_name: q.n, category_label: q.c, is_vip: q.v, is_courtesy: /^(CORTES|PRENSA)/.test(q.c), checked_in_at: new Date().toISOString() }
      : { result: "OK", demo: true, short_code: t!.short_code, attendee_name: t!.attendee_name, category_label: t!.category_label, is_vip: t!.is_vip, is_courtesy: t!.is_courtesy, checked_in_at: new Date().toISOString() };
  }
  if (!isUuid(eventId)) return { result: "INVALID" };
  const [r] = await sql<{ j: Record<string, unknown> }[]>`select validate_and_checkin_ticket(${eventId}::uuid, ${id}, ${by.slice(0, 40)}) as j`;
  const j = r.j;
  return {
    result: j.result as ScanResultCode,
    short_code: j.short_code as string | undefined,
    attendee_name: j.attendee_name as string | undefined,
    category_label: j.category_label as string | undefined,
    is_vip: j.is_vip as boolean | undefined,
    is_courtesy: j.is_courtesy as boolean | undefined,
    checked_in_at: j.checked_in_at ? new Date(j.checked_in_at as string).toISOString() : null,
  };
}

/** Búsqueda manual (plan B): por código ND-XXXX o por nombre / apellido. */
export async function searchDoor(eventId: string, q: string): Promise<DoorTicket[]> {
  const term = q.trim().slice(0, 60);
  if (term.length < 2) return [];
  const sc = SHORT.exec(term);
  if (DEMO) {
    if (eventId !== demoEvent().id) return [];
    const n = normName(term);
    return demoTickets()
      .filter((t) => (sc ? t.short_code === `ND-${sc[1].toUpperCase()}` : normName(t.attendee_name).includes(n)))
      .slice(0, 20)
      .map((t) => ({ short_code: t.short_code, attendee_name: t.attendee_name, category_label: t.category_label, is_vip: t.is_vip, is_courtesy: t.is_courtesy, status: "VALID", checked_in_at: null }));
  }
  if (!isUuid(eventId)) return [];
  const rows = sc
    ? await sql<DoorTicket[]>`select short_code, attendee_name, category_label, is_vip, is_courtesy, status, checked_in_at
        from tickets where event_id = ${eventId}::uuid and short_code = ${`ND-${sc[1].toUpperCase()}`} limit 5`
    : await sql<DoorTicket[]>`select short_code, attendee_name, category_label, is_vip, is_courtesy, status, checked_in_at
        from tickets where event_id = ${eventId}::uuid
         and regexp_replace(translate(lower(attendee_name), 'áéíóúüñàèìòù', 'aeiouunaeiou'), '\\s+', ' ', 'g') like ${"%" + normName(term).replace(/[%_\\]/g, "") + "%"}
         order by status = 'VALID' desc, attendee_name limit 20`;
  return rows.map((r) => ({ ...r, checked_in_at: r.checked_in_at ? new Date(r.checked_in_at).toISOString() : null }));
}

export async function doorStats(eventId: string): Promise<DoorStats | null> {
  if (DEMO) {
    if (eventId !== demoEvent().id) return null;
    const t = demoTickets();
    return { capacity: DEMO_EVENT_ADMIN.total_capacity, issued: t.length, inside: 0, vipIssued: t.filter((x) => x.is_vip).length, vipInside: 0, vipStock: DEMO_TIERS_ADMIN.filter((x) => x.is_vip).reduce((a, x) => a + x.total_stock, 0) };
  }
  if (!isUuid(eventId)) return null;
  const [r] = await sql<{ capacity: number; issued: number; inside: number; vip_issued: number; vip_inside: number; vip_stock: number }[]>`
    select e.total_capacity as capacity,
      (select count(*) from tickets where event_id = e.id and status <> 'REVOKED')::int as issued,
      (select count(*) from tickets where event_id = e.id and status = 'USED')::int as inside,
      (select count(*) from tickets where event_id = e.id and status <> 'REVOKED' and is_vip)::int as vip_issued,
      (select count(*) from tickets where event_id = e.id and status = 'USED' and is_vip)::int as vip_inside,
      (select coalesce(sum(total_stock), 0) from ticket_tiers where event_id = e.id and is_vip)::int as vip_stock
    from events e where e.id = ${eventId}::uuid`;
  if (!r) return null;
  return { capacity: r.capacity, issued: r.issued, inside: r.inside, vipIssued: r.vip_issued, vipInside: r.vip_inside, vipStock: r.vip_stock };
}
