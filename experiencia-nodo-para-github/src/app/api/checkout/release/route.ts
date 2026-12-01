import { NextResponse } from "next/server";
import { z } from "zod";
import { release } from "@/lib/orders";

/** El comprador cancela: libera el stock retenido. */
export async function POST(req: Request) {
  const p = z.object({ token: z.string().min(16).max(4096) }).safeParse(await req.json().catch(() => null));
  if (p.success) await release(p.data.token).catch(() => {});
  return NextResponse.json({ ok: true });
}
