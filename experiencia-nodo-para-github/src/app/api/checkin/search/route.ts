import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth";
import { searchDoor } from "@/lib/checkin";

/** Búsqueda manual en puerta: nombre / apellido o código ND-XXXX. Sin precios. */
export async function GET(req: Request) {
  const s = await authorize("checkin");
  if (!s) return NextResponse.json({ error: "Sesión vencida" }, { status: 401 });
  const u = new URL(req.url);
  const rows = await searchDoor(u.searchParams.get("e") ?? "", u.searchParams.get("q") ?? "");
  return NextResponse.json({ rows }, { headers: { "cache-control": "no-store" } });
}
