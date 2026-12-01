import { authorize } from "@/lib/auth";
import { allAttendees, getAdminEvent, listWaitlist } from "@/lib/admin";

/** CSV para Excel (UTF-8 con BOM, separador ;). Evita inyección de fórmulas. */
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
const art = (iso: string | null) => (iso ? new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso)) : "");

export async function GET(req: Request) {
  const s = await authorize("admin");
  if (!s) return new Response("No autorizado", { status: 401 });
  const u = new URL(req.url);
  const type = u.searchParams.get("type");
  let body: string, name: string;
  if (type === "asistentes") {
    const ev = await getAdminEvent(u.searchParams.get("e") ?? "");
    if (!ev) return new Response("Evento no encontrado", { status: 404 });
    const rows = await allAttendees(ev.id);
    body = csv([["Código", "Nombre", "Categoría", "VIP", "Cortesía", "Estado", "Ingresó", "Comprador", "Email comprador", "Emitido"],
      ...rows.map((r) => [r.short_code, r.attendee_name, r.category_label, r.is_vip ? "Sí" : "No", r.is_courtesy ? "Sí" : "No", r.status, art(r.checked_in_at), r.buyer_name, r.buyer_email, art(r.created_at)])]);
    name = `asistentes-${ev.slug}.csv`;
  } else if (type === "espera") {
    const rows = await listWaitlist();
    body = csv([["Nombre", "Email", "Teléfono", "Formato", "Evento", "Fecha"], ...rows.map((r) => [r.full_name, r.email, r.phone, r.target_format, r.event_title, art(r.created_at)])]);
    name = "lista-de-espera.csv";
  } else return new Response("Tipo inválido", { status: 400 });
  return new Response(body, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" },
  });
}
