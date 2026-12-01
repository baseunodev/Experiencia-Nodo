import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

/**
 * Firma de tokens del MODO DEMO (sin base). Nada de esto se usa con base real:
 * ahí los pases y reservas viven en Postgres.
 */
const rawKey = () => process.env.AUTH_SESSION_SECRET || "nodo-demo-solo-pruebas-no-usar-en-produccion";
const jwtKey = () => new TextEncoder().encode(rawKey());

export const signDemo = (payload: Record<string, unknown>) =>
  new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().sign(jwtKey());

export async function verifyDemo<T>(token: string, kind: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, jwtKey(), { algorithms: ["HS256"] });
    return payload.k === kind ? (payload as T) : null;
  } catch { return null; }
}

/** QR del demo: lleva el pase firmado adentro para que /checkin lo pueda leer sin base. */
export type DemoQr = { s: string; n: string; c: string; v: boolean };
const mac = (body: string) => createHmac("sha256", rawKey()).update(body).digest().subarray(0, 12).toString("base64url");

export function demoQrToken(p: DemoQr): string {
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `NODO-D${body}.${mac(body)}`;
}

export function readDemoQr(token: string): DemoQr | null {
  const m = /^NODO-D([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]{16})$/.exec(token.trim());
  if (!m) return null;
  const a = Buffer.from(mac(m[1])), b = Buffer.from(m[2]);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(m[1], "base64url").toString("utf8")) as DemoQr;
    return typeof p.s === "string" && typeof p.n === "string" ? p : null;
  } catch { return null; }
}
