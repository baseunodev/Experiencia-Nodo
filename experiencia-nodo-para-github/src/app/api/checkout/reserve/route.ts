import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { reserve, CheckoutError, CHECKOUT_MESSAGES } from "@/lib/orders";

const Body = z.object({
  event_id: z.string().min(1).max(64),
  items: z.array(z.object({ tier_id: z.string().min(1).max(64), quantity: z.number().int().min(1).max(10) })).min(1).max(10),
});

/** Reserva el stock por 10 minutos (hold) y devuelve el token del checkout. */
export async function POST(req: Request) {
  if (!(await rateLimit(`rv:${clientIp(req)}`, 600, 20)))
    return NextResponse.json({ error: "Demasiados intentos. Probá en unos minutos." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Selección inválida." }, { status: 400 });
  try {
    const r = await reserve(parsed.data.event_id, parsed.data.items);
    return NextResponse.json(r);
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: CHECKOUT_MESSAGES[e.code] ?? "No pudimos reservar.", code: e.code }, { status: 409 });
    console.error("reserve", e);
    return NextResponse.json({ error: "No pudimos reservar. Probá de nuevo." }, { status: 500 });
  }
}
