"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, destroySession, matchPasscode } from "./auth";
import { rateLimit } from "./rate-limit";

export type LoginState = { error?: string };

const Login = z.object({
  area: z.enum(["admin", "checkin"]),
  name: z.string().trim().min(2).max(40),
  code: z.string().min(1).max(200),
});

export async function loginAction(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const p = Login.safeParse({ area: fd.get("area"), name: fd.get("name"), code: fd.get("code") });
  if (!p.success) return { error: "Completá tu nombre y la clave." };
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  if (!(await rateLimit(`lg:${ip}`, 15 * 60, 10))) return { error: "Demasiados intentos. Esperá unos minutos." };

  const role = matchPasscode(p.data.code, p.data.area);
  if (role === "DISABLED") return { error: "El acceso no está configurado en el servidor (faltan las claves)." };
  if (!role) {
    await new Promise((r) => setTimeout(r, 400));
    return { error: "Clave incorrecta." };
  }
  await createSession({ role, name: p.data.name });
  redirect(p.data.area === "admin" ? "/admin" : "/checkin");
}

export async function logoutAction(fd: FormData): Promise<void> {
  await destroySession();
  redirect(fd.get("area") === "checkin" ? "/checkin/login" : "/admin/login");
}
