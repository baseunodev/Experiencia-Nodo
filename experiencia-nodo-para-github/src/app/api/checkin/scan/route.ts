import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize } from "@/lib/auth";
import { scanTicket } from "@/lib/checkin";

const Body = z.object({ event_id: z.string().min(1).max(64), identifier: z.string().min(1).max(400) });

/** Valida un QR o código ND-XXXX y registra el ingreso (una sola vez). Staff de puerta o admin. */
export async function POST(req: Request) {
  const s = await authorize("checkin");
  if (!s) return NextResponse.json({ error: "Sesión vencida" }, { status: 401 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Pedido inválido" }, { status: 400 });
  const r = await scanTicket(p.data.event_id, p.data.identifier, s.name);
  return NextResponse.json(r, { headers: { "cache-control": "no-store" } });
}
