import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { doorStats } from "@/lib/checkin";

/** Contador en vivo de la puerta (adentro / emitidos / VIP). */
export async function GET(req: Request) {
  const s = await authorize("checkin");
  if (!s) return NextResponse.json({ error: "Sesión vencida" }, { status: 401 });
  const st = await doorStats(new URL(req.url).searchParams.get("e") ?? "");
  if (!st) return NextResponse.json({ error: "Evento no encontrado" }, { status: 404 });
  return NextResponse.json(st, { headers: { "cache-control": "no-store" } });
}
