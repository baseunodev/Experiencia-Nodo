"use server";
import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { sql } from "@/lib/db";
import { DEMO, demoEvent } from "@/lib/demo";
import { authorize, type Session } from "@/lib/auth";
import { signDemo } from "@/lib/demo-pass";

/**
 * Fase 3 · Escrituras del panel. Cada acción vuelve a validar la sesión ADMIN
 * (una Server Action es un endpoint público) y los datos con zod.
 */
export type ActionState = { ok?: boolean; error?: string; msg?: string; link?: string };

const DEMO_MSG = "Modo demo: los cambios no se guardan hasta conectar la base de datos.";
const UUID = z.string().uuid();

async function guard(): Promise<Session | ActionState> {
  const s = await authorize("admin");
  if (!s) return { error: "Tu sesión venció. Volvé a entrar." };
  if (DEMO) return { error: DEMO_MSG };
  return s;
}
const isErr = (x: Session | ActionState): x is ActionState => !("role" in x);

async function audit(s: Session, action: string, eventId: string | null, detail: Record<string, unknown> = {}) {
  await sql`insert into staff_audit (role, staff_name, action, event_id, detail)
            values (${s.role}, ${s.name}, ${action}, ${eventId}, ${sql.json(JSON.parse(JSON.stringify(detail)))})`;
}

function dbError(e: unknown): ActionState {
  const m = e instanceof Error ? e.message : String(e);
  if (m.includes("tier_stock_bounds")) return { error: "El stock no puede ser menor a lo ya vendido." };
  if (m.includes("CAPACITY_EXCEEDED")) return { error: "No alcanza el aforo del evento para emitir eso." };
  if (m.includes("ATTENDEES_REQUIRED")) return { error: "Completá el nombre de cada acceso." };
  if (m.includes("duplicate key") && m.includes("slug")) return { error: "Ya existe un evento con esa dirección." };
  console.error("[admin]", m);
  return { error: "No se pudo guardar. Probá de nuevo." };
}

// ---------------------------------------------------------------- helpers
const txt = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const on = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
/** "2027-01-15T23:30" (hora Argentina) → ISO UTC */
const artToIso = (v: string) => (v ? new Date(`${v}:00-03:00`).toISOString() : null);
const optUrl = z.string().max(500).refine((v) => v === "" || v.startsWith("/") || /^https:\/\//.test(v), "URL inválida");

const Faq = z.array(z.object({ q: z.string().trim().min(3).max(200), a: z.string().trim().min(3).max(1200) })).max(20);

const EventSchema = z.object({
  id: UUID,
  format: z.enum(["NODO_CENTRAL", "NODO_HOUSE", "UMBRAL"]),
  title: z.string().min(2).max(80),
  subtitle: z.string().max(120),
  tagline: z.string().max(80),
  city: z.string().min(2).max(60),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  date_to_confirm: z.boolean(),
  doors_open_label: z.string().max(20),
  venue_name: z.string().min(2).max(120),
  venue_address: z.string().max(160),
  hide_venue_publicly: z.boolean(),
  total_capacity: z.coerce.number().int().min(1).max(100000),
  campaign_mode: z.enum(["MISTERIO", "REVELACION", "VENTA_ACTIVA", "AGOTADO", "ARCHIVO"]),
  sales_open_at: z.string().regex(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})?$/),
  ticker_text: z.string().max(140),
  show_foliage_texture: z.boolean(),
  promo_field_enabled: z.boolean(),
  description: z.string().max(1200),
  recap_url: optUrl,
  hero_image_url: optUrl,
  hero_video_url: optUrl,
  is_featured: z.boolean(),
  faq: z.string().max(30000),
});

export async function saveEvent(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  const p = EventSchema.safeParse({
    id: txt(fd, "id"), format: txt(fd, "format"), title: txt(fd, "title"), subtitle: txt(fd, "subtitle"), tagline: txt(fd, "tagline"),
    city: txt(fd, "city"), event_date: txt(fd, "event_date"), date_to_confirm: on(fd, "date_to_confirm"),
    doors_open_label: txt(fd, "doors_open_label"), venue_name: txt(fd, "venue_name"), venue_address: txt(fd, "venue_address"),
    hide_venue_publicly: on(fd, "hide_venue_publicly"), total_capacity: txt(fd, "total_capacity"), campaign_mode: txt(fd, "campaign_mode"),
    sales_open_at: txt(fd, "sales_open_at"), ticker_text: txt(fd, "ticker_text"), show_foliage_texture: on(fd, "show_foliage_texture"),
    promo_field_enabled: on(fd, "promo_field_enabled"), description: txt(fd, "description"), recap_url: txt(fd, "recap_url"),
    hero_image_url: txt(fd, "hero_image_url"), hero_video_url: txt(fd, "hero_video_url"), is_featured: on(fd, "is_featured"),
    faq: txt(fd, "faq") || "[]",
  });
  if (!p.success) return { error: "Revisá los campos: " + p.error.issues.map((i) => i.path.join(".")).join(", ") };
  let faq: z.infer<typeof Faq>;
  try { faq = Faq.parse(JSON.parse(p.data.faq)); } catch { return { error: "Cada pregunta frecuente necesita pregunta y respuesta." }; }
  const d = p.data;
  try {
    const [c] = await sql<{ n: number }[]>`select event_committed_qty(${d.id}::uuid) as n`;
    if (d.total_capacity < c.n) return { error: `El aforo no puede ser menor a los ${c.n} accesos ya emitidos o reservados.` };
    await sql.begin(async (tx) => {
      if (d.is_featured) await tx`update events set is_featured = false where id <> ${d.id}::uuid and is_featured`;
      await tx`update events set
        format = ${d.format}, title = ${d.title}, subtitle = ${d.subtitle || null}, tagline = ${d.tagline}, city = ${d.city},
        event_date = ${artToIso(d.event_date)}, date_to_confirm = ${d.date_to_confirm}, doors_open_label = ${d.doors_open_label || null},
        venue_name = ${d.venue_name}, venue_address = ${d.venue_address || null}, hide_venue_publicly = ${d.hide_venue_publicly},
        total_capacity = ${d.total_capacity}, campaign_mode = ${d.campaign_mode}, sales_open_at = ${artToIso(d.sales_open_at)},
        ticker_text = ${d.ticker_text || null}, show_foliage_texture = ${d.show_foliage_texture}, promo_field_enabled = ${d.promo_field_enabled},
        description = ${d.description || null}, recap_url = ${d.recap_url || null}, hero_image_url = ${d.hero_image_url || null},
        hero_video_url = ${d.hero_video_url || null}, is_featured = ${d.is_featured}, faq_json = ${tx.json(faq)}
       where id = ${d.id}::uuid`;
    });
    await audit(g, "Editó el evento", d.id, { title: d.title, campaign_mode: d.campaign_mode });
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true, msg: "Evento guardado." };
}

const NewEvent = z.object({
  format: z.enum(["NODO_CENTRAL", "NODO_HOUSE", "UMBRAL"]),
  title: z.string().trim().min(2).max(80),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  total_capacity: z.coerce.number().int().min(1).max(100000),
});
const slugify = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "evento";

export async function createEvent(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  const p = NewEvent.safeParse({ format: txt(fd, "format"), title: txt(fd, "title"), event_date: txt(fd, "event_date"), total_capacity: txt(fd, "total_capacity") });
  if (!p.success) return { error: "Completá formato, nombre, fecha y aforo." };
  const slug = `${slugify(p.data.title)}-${randomBytes(2).toString("hex")}`;
  let id: string;
  try {
    // Arranca en MISTERIO (no vende) y con locación oculta: nada se publica hasta que lo decidas.
    const [r] = await sql<{ id: string }[]>`insert into events (slug, format, title, event_date, venue_name, hide_venue_publicly, total_capacity, campaign_mode, tagline)
      values (${slug}, ${p.data.format}, ${p.data.title}, ${artToIso(p.data.event_date)}, 'Locación a confirmar', true, ${p.data.total_capacity}, 'MISTERIO', '')
      returning id`;
    id = r.id;
    await audit(g, "Creó un evento", id, { title: p.data.title });
  } catch (e) { return dbError(e); }
  redirect(`/admin/evento?e=${id}&nuevo=1`);
}

const Costs = z.object({
  id: UUID,
  cost_venue: z.coerce.number().min(0).max(1e11), cost_production: z.coerce.number().min(0).max(1e11),
  cost_marketing: z.coerce.number().min(0).max(1e11), cost_operations: z.coerce.number().min(0).max(1e11),
  costs_are_reference: z.boolean(),
});
const money = (v: string) => v.replace(/[^\d]/g, "") || "0";

export async function saveCosts(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  const p = Costs.safeParse({
    id: txt(fd, "id"), cost_venue: money(txt(fd, "cost_venue")), cost_production: money(txt(fd, "cost_production")),
    cost_marketing: money(txt(fd, "cost_marketing")), cost_operations: money(txt(fd, "cost_operations")),
    costs_are_reference: on(fd, "costs_are_reference"),
  });
  if (!p.success) return { error: "Revisá los montos." };
  const d = p.data;
  try {
    await sql`update events set cost_venue = ${d.cost_venue}, cost_production = ${d.cost_production}, cost_marketing = ${d.cost_marketing},
      cost_operations = ${d.cost_operations}, costs_are_reference = ${d.costs_are_reference} where id = ${d.id}::uuid`;
    await audit(g, "Actualizó costos", d.id);
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true, msg: "Costos guardados." };
}

const Tier = z.object({
  id: z.union([UUID, z.literal("")]),
  event_id: UUID,
  name: z.string().trim().min(2).max(80),
  description: z.string().max(300),
  benefits: z.array(z.string().trim().min(1).max(80)).max(8),
  price: z.coerce.number().min(0).max(1e9),
  total_stock: z.coerce.number().int().min(0).max(100000),
  max_per_order: z.coerce.number().int().min(1).max(10),
  is_vip: z.boolean(), is_active: z.boolean(), auto_activate_next: z.boolean(), show_price_when_upcoming: z.boolean(),
});

export async function saveTier(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  const p = Tier.safeParse({
    id: txt(fd, "id"), event_id: txt(fd, "event_id"), name: txt(fd, "name"), description: txt(fd, "description"),
    benefits: txt(fd, "benefits").split("\n").map((s) => s.trim()).filter(Boolean),
    price: money(txt(fd, "price")), total_stock: txt(fd, "total_stock"), max_per_order: txt(fd, "max_per_order"),
    is_vip: on(fd, "is_vip"), is_active: on(fd, "is_active"), auto_activate_next: on(fd, "auto_activate_next"),
    show_price_when_upcoming: on(fd, "show_price_when_upcoming"),
  });
  if (!p.success) return { error: "Revisá los campos del lote: " + p.error.issues.map((i) => i.path.join(".")).join(", ") };
  const d = p.data;
  try {
    if (d.id) {
      const [cur] = await sql<{ sold_count: number; held: number }[]>`select sold_count, held from tier_availability where id = ${d.id}::uuid and event_id = ${d.event_id}::uuid`;
      if (!cur) return { error: "Ese lote ya no existe." };
      if (d.total_stock < cur.sold_count + Number(cur.held)) return { error: `El stock no puede ser menor a ${cur.sold_count + Number(cur.held)} (vendidas + reservadas).` };
      await sql`update ticket_tiers set name = ${d.name}, description = ${d.description || null}, benefits = ${sql.json(d.benefits)},
        price = ${d.price}, total_stock = ${d.total_stock}, max_per_order = ${d.max_per_order}, is_vip = ${d.is_vip}, is_active = ${d.is_active},
        auto_activate_next = ${d.auto_activate_next}, show_price_when_upcoming = ${d.show_price_when_upcoming}
        where id = ${d.id}::uuid and event_id = ${d.event_id}::uuid`;
      await audit(g, `Editó el lote ${d.name}`, d.event_id, { price: d.price, total_stock: d.total_stock, is_active: d.is_active });
    } else {
      await sql`insert into ticket_tiers (event_id, name, description, benefits, price, total_stock, max_per_order, is_vip, is_active, auto_activate_next, show_price_when_upcoming, sort_order)
        values (${d.event_id}::uuid, ${d.name}, ${d.description || null}, ${sql.json(d.benefits)}, ${d.price}, ${d.total_stock}, ${d.max_per_order},
          ${d.is_vip}, ${d.is_active}, ${d.auto_activate_next}, ${d.show_price_when_upcoming},
          (select coalesce(max(sort_order), 0) + 1 from ticket_tiers where event_id = ${d.event_id}::uuid))`;
      await audit(g, `Creó el lote ${d.name}`, d.event_id, { price: d.price, total_stock: d.total_stock });
    }
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true, msg: d.id ? "Lote guardado." : "Lote creado." };
}

export async function moveTier(tierId: string, dir: -1 | 1): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  if (!UUID.safeParse(tierId).success || (dir !== 1 && dir !== -1)) return { error: "Pedido inválido." };
  try {
    await sql.begin(async (tx) => {
      const [t] = await tx<{ event_id: string; sort_order: number }[]>`select event_id, sort_order from ticket_tiers where id = ${tierId}::uuid for update`;
      if (!t) return;
      const [n] = dir < 0
        ? await tx<{ id: string; sort_order: number }[]>`select id, sort_order from ticket_tiers where event_id = ${t.event_id} and sort_order < ${t.sort_order} order by sort_order desc limit 1`
        : await tx<{ id: string; sort_order: number }[]>`select id, sort_order from ticket_tiers where event_id = ${t.event_id} and sort_order > ${t.sort_order} order by sort_order asc limit 1`;
      if (!n) return;
      await tx`update ticket_tiers set sort_order = ${n.sort_order} where id = ${tierId}::uuid`;
      await tx`update ticket_tiers set sort_order = ${t.sort_order} where id = ${n.id}::uuid`;
    });
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true };
}

export async function deleteTier(tierId: string): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  if (!UUID.safeParse(tierId).success) return { error: "Pedido inválido." };
  try {
    const [t] = await sql<{ event_id: string; name: string; sold_count: number; used: boolean }[]>`
      select event_id, name, sold_count, exists (select 1 from order_items where tier_id = ticket_tiers.id) as used
        from ticket_tiers where id = ${tierId}::uuid`;
    if (!t) return { error: "Ese lote ya no existe." };
    if (t.sold_count > 0 || t.used) return { error: "Un lote con ventas o reservas no se puede borrar. Pausalo." };
    await sql`delete from ticket_tiers where id = ${tierId}::uuid`;
    await audit(g, `Borró el lote ${t.name}`, t.event_id);
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true };
}

const Courtesy = z.object({
  event_id: UUID,
  category: z.enum(["CORTESÍA GENERAL", "CORTESÍA VIP", "PRENSA / STAFF"]),
  names: z.array(z.string().trim().min(3).max(80)).min(1).max(20),
  email: z.union([z.string().trim().email().max(120), z.literal("")]),
  phone: z.string().trim().max(30),
});
const ALPH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const shortCode = () => "ND-" + Array.from(randomBytes(4), (b) => ALPH[b % ALPH.length]).join("");

export async function issueCourtesy(_p: ActionState, fd: FormData): Promise<ActionState> {
  const s = await authorize("admin");
  if (!s) return { error: "Tu sesión venció. Volvé a entrar." };
  const qty = Math.min(20, Math.max(1, Number(fd.get("qty")) || 1));
  const p = Courtesy.safeParse({
    event_id: txt(fd, "event_id"), category: txt(fd, "category"),
    names: Array.from({ length: qty }, (_, i) => txt(fd, `name_${i}`)), email: txt(fd, "email"), phone: txt(fd, "phone"),
  });
  if (!p.success) return { error: "Completá la categoría y el nombre de cada acceso (y un email válido si lo cargás)." };
  const d = p.data;
  if (DEMO) {
    // En demo el pase se genera igual (token firmado) para poder probar el QR en /checkin.
    if (d.event_id !== demoEvent().id) return { error: "Evento no encontrado." };
    const t = await signDemo({ k: "order", ev: d.event_id, n: d.names[0], tot: 0, at: new Date().toISOString(),
      p: d.names.map((n) => ({ s: shortCode(), n, c: d.category, v: d.category === "CORTESÍA VIP" })) });
    return { ok: true, msg: `${d.names.length} ${d.names.length === 1 ? "acceso emitido" : "accesos emitidos"} (demo: no se guarda en la base).`, link: `/acceso/${t}` };
  }
  try {
    const [r] = await sql<{ t: string }[]>`select issue_courtesy(${d.event_id}::uuid, ${d.category}, ${sql.json(d.names)}, ${d.email}, ${d.phone}) as t`;
    await audit(s, `Emitió ${d.names.length} cortesía(s) ${d.category}`, d.event_id, { names: d.names });
    refresh();
    return { ok: true, msg: `${d.names.length} ${d.names.length === 1 ? "acceso emitido" : "accesos emitidos"}.`, link: `/acceso/${r.t}` };
  } catch (e) { return dbError(e); }
}

export async function revokeTicket(ticketId: string, returnStock: boolean): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  if (!UUID.safeParse(ticketId).success) return { error: "Pedido inválido." };
  try {
    const [t] = await sql<{ event_id: string; short_code: string }[]>`select event_id, short_code from tickets where id = ${ticketId}::uuid`;
    if (!t) return { error: "Ese acceso no existe." };
    await sql`select revoke_ticket(${ticketId}::uuid, ${returnStock === true})`;
    await audit(g, `Anuló ${t.short_code}${returnStock ? " (devolvió cupo)" : ""}`, t.event_id);
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true, msg: "Acceso anulado." };
}

export async function resetSimulation(_p: ActionState, fd: FormData): Promise<ActionState> {
  const g = await guard(); if (isErr(g)) return g;
  if (txt(fd, "confirm") !== "RESETEAR") return { error: "Escribí RESETEAR para confirmar." };
  try {
    await sql`select reset_simulation_data()`;
    await audit(g, "Reseteó los datos de prueba", null);
  } catch (e) { return dbError(e); }
  refresh();
  return { ok: true, msg: "Listo: se borraron las órdenes y accesos de prueba." };
}
