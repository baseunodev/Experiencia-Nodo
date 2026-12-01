import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { findOrders } from "@/lib/orders";
import { DEMO } from "@/lib/demo";

const Body = z.object({
  email: z.email().max(160),
  dni: z.string().transform((s) => s.replace(/[.\s-]/g, "")).pipe(z.string().regex(/^\d{6,9}$/)),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`ma:${clientIp(req)}`, 600, 10)))
    return NextResponse.json({ error: "Demasiados intentos. Probá en unos minutos." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Revisá el email y el DNI (solo números)." }, { status: 400 });
  const orders = await findOrders(p.data.email, p.data.dni);
  return NextResponse.json({ orders, demo: DEMO });
}
