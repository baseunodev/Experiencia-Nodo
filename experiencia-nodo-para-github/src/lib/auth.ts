import "server-only";
import { timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { DEMO } from "./demo";

/**
 * Fase 3 · Sesiones del staff (cookie HttpOnly firmada con jose).
 * ADMIN: todo el panel. DOOR_STAFF: solo /checkin (nunca ve precios ni recaudación).
 * Con base real las claves salen SOLO de variables de entorno. En modo demo (sin base),
 * si no hay variables, se usan claves de prueba documentadas en el README.
 */
export type Role = "ADMIN" | "DOOR_STAFF";
export type Session = { role: Role; name: string };

export const SESSION_COOKIE = "nodo_staff";
const MAX_AGE = 12 * 60 * 60; // 12 h: alcanza para una noche de evento completa

const DEMO_SECRET = "nodo-demo-solo-pruebas-no-usar-en-produccion";
const DEMO_PASSCODES: Record<Role, string> = { ADMIN: "nodo-admin-demo", DOOR_STAFF: "nodo-puerta-demo" };

function secret(): Uint8Array | null {
  const s = process.env.AUTH_SESSION_SECRET ?? "";
  if (s.length >= 32) return new TextEncoder().encode(s);
  return DEMO ? new TextEncoder().encode(DEMO_SECRET) : null;
}

function passcode(role: Role): string | null {
  const v = (role === "ADMIN" ? process.env.ADMIN_PASSCODE : process.env.DOOR_STAFF_PASSCODE) ?? "";
  if (v.length >= 8) return v;
  return DEMO ? DEMO_PASSCODES[role] : null;
}

/** Estado de configuración (sin revelar valores) para la pestaña Sistema. */
export function authConfig() {
  return {
    secret: (process.env.AUTH_SESSION_SECRET ?? "").length >= 32,
    admin: (process.env.ADMIN_PASSCODE ?? "").length >= 8,
    door: (process.env.DOOR_STAFF_PASSCODE ?? "").length >= 8,
    demoFallback: DEMO,
  };
}

const sameText = (a: string, b: string) => {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
};

/** Devuelve el rol que corresponde a la clave, o null. En /checkin también entra la clave de admin. */
export function matchPasscode(code: string, area: "admin" | "checkin"): Role | null | "DISABLED" {
  const admin = passcode("ADMIN");
  const door = passcode("DOOR_STAFF");
  if (!secret() || (area === "admin" ? !admin : !admin && !door)) return "DISABLED";
  if (admin && sameText(code, admin)) return "ADMIN";
  if (area === "checkin" && door && sameText(code, door)) return "DOOR_STAFF";
  return null;
}

export async function createSession(s: Session): Promise<void> {
  const key = secret();
  if (!key) throw new Error("AUTH_DISABLED");
  const jwt = await new SignJWT({ k: "staff", role: s.role, name: s.name })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(key);
  (await cookies()).set(SESSION_COOKIE, jwt, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const key = secret();
  const raw = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!key || !raw) return null;
  try {
    const { payload } = await jwtVerify(raw, key, { algorithms: ["HS256"] });
    if (payload.k !== "staff" || (payload.role !== "ADMIN" && payload.role !== "DOOR_STAFF")) return null;
    return { role: payload.role, name: String(payload.name ?? "").slice(0, 40) || "Staff" };
  } catch { return null; }
}

/** Para páginas: redirige al login si no hay sesión con alguno de los roles. */
export async function requirePage(area: "admin" | "checkin"): Promise<Session> {
  const s = await getSession();
  const ok = s && (area === "admin" ? s.role === "ADMIN" : true);
  if (!ok) redirect(area === "admin" ? "/admin/login" : "/checkin/login");
  return s!;
}

/** Para Route Handlers y Server Actions: null si no autorizado. */
export async function authorize(area: "admin" | "checkin"): Promise<Session | null> {
  const s = await getSession();
  if (!s) return null;
  if (area === "admin" && s.role !== "ADMIN") return null;
  return s;
}

/** En modo demo sin claves configuradas, la clave de prueba se muestra en el login (no hay datos reales). */
export function demoHint(area: "admin" | "checkin"): string | null {
  if (!DEMO) return null;
  const role: Role = area === "admin" ? "ADMIN" : "DOOR_STAFF";
  const env = role === "ADMIN" ? process.env.ADMIN_PASSCODE : process.env.DOOR_STAFF_PASSCODE;
  return (env ?? "").length >= 8 ? null : DEMO_PASSCODES[role];
}
