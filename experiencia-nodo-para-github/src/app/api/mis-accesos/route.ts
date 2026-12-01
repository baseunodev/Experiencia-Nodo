import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { findOrders } from "@/lib/orders";
import { DEMO } from "@/lib/demo";

const Body = z.object({ email: z.email().max(160), name: z.string().trim().min(3).max(80) });

/** Recuperar accesos: email de la compra + nombre (del comprador o de un asistente). */
export async function POST(req: Request) {
  if (!(await rateLimit(`ma:${clientIp(req)}`, 600, 10)))
    return NextResponse.json({ error: "Demasiados intentos. Probá en unos minutos." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Revisá el email y el nombre." }, { status: 400 });
  const orders = await findOrders(p.data.email, p.data.name);
  return NextResponse.json({ orders, demo: DEMO });
}
