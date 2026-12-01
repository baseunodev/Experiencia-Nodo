import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { DEMO } from "@/lib/demo";

const Body = z.object({
  event_id: z.uuid().nullable().optional(),
  target_format: z.enum(["NODO_CENTRAL", "NODO_HOUSE", "UMBRAL", "PROXIMA_EDICION"]),
  full_name: z.string().trim().min(1).max(120),
  email: z.email().max(160),
  phone: z.string().trim().max(40).nullable().optional(),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`wl:${clientIp(req)}`, 600, 12))) {
    return NextResponse.json({ error: "Demasiados intentos. Probá en unos minutos." }, { status: 429 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisá los datos ingresados." }, { status: 400 });
  const d = parsed.data;
  // Modo demo (sin base): valida pero no guarda.
  if (DEMO) return NextResponse.json({ ok: true, demo: true });
  const email = d.email.toLowerCase();
  await sql`
    insert into waitlist_leads (event_id, target_format, full_name, email, phone)
    select ${d.event_id ?? null}, ${d.target_format}, ${d.full_name}, ${email}, ${d.phone ?? null}
    where not exists (
      select 1 from waitlist_leads
      where lower(email) = ${email} and target_format = ${d.target_format}
        and event_id is not distinct from ${d.event_id ?? null}::uuid
    )`;
  return NextResponse.json({ ok: true });
}
