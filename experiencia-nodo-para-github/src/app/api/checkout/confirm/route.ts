import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { confirm, CheckoutError, CHECKOUT_MESSAGES } from "@/lib/orders";

const dni = z.string().transform((s) => s.replace(/[.\s-]/g, "")).pipe(z.string().regex(/^\d{6,9}$/, "DNI inválido"));
const Body = z.object({
  token: z.string().min(16).max(4096),
  name: z.string().trim().min(3).max(80),
  email: z.email().max(160),
  dni,
  phone: z.string().trim().max(40).optional().nullable(),
  attendees: z.array(z.object({
    name: z.string().trim().max(80),
    dni: z.string().transform((s) => s.replace(/[.\s-]/g, "")).pipe(z.string().regex(/^(\d{6,9})?$/)),
  })).max(9).default([]),
  terms: z.literal(true),
});

/** Pago simulado: confirma la reserva y emite un QR por acceso. */
export async function POST(req: Request) {
  if (!(await rateLimit(`cf:${clientIp(req)}`, 600, 20)))
    return NextResponse.json({ error: "Demasiados intentos. Probá en unos minutos." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Revisá los datos: nombre, email y DNI (solo números)." }, { status: 400 });
  const d = parsed.data;
  try {
    const access = await confirm(d.token, { name: d.name, email: d.email.toLowerCase(), dni: d.dni, phone: d.phone || null, attendees: d.attendees });
    return NextResponse.json({ access });
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: CHECKOUT_MESSAGES[e.code] ?? "No pudimos confirmar.", code: e.code }, { status: 409 });
    console.error("confirm", e);
    return NextResponse.json({ error: "No pudimos confirmar. Probá de nuevo." }, { status: 500 });
  }
}
