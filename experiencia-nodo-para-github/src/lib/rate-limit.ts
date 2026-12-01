import "server-only";
import { sql } from "./db";
import { DEMO } from "./demo";

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

/** true = permitido. Ventana fija persistida en Postgres (sirve en serverless). */
export async function rateLimit(key: string, windowSeconds: number, max: number): Promise<boolean> {
  if (DEMO) return true; // sin base: el endpoint no guarda nada
  const [r] = await sql<{ ok: boolean }[]>`select hit_rate_limit(${key}, ${windowSeconds}, ${max}) as ok`;
  return r.ok;
}
