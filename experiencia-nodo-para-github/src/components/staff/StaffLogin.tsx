"use client";
import { KeyRound, Loader2, UserRound } from "lucide-react";
import { loginAction } from "@/lib/staff-actions";
import { PyramidMark } from "@/components/brand/BrandMarks";
import { useFormAction } from "./Fields";

/** Login del staff: nombre (queda registrado en cada ingreso / cambio) + clave del área. */
export function StaffLogin({ area, demoHint }: { area: "admin" | "checkin"; demoHint: string | null }) {
  const [state, onSubmit, pending] = useFormAction(loginAction, {});
  const door = area === "checkin";
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="flex flex-col items-center text-center">
          <PyramidMark className="h-10 w-12" />
          <p className="label mt-5 text-gold">Experiencia NODO</p>
          <h1 className="display mt-2 text-[40px]">{door ? "Puerta" : "Panel"}</h1>
          <p className="mt-2 text-[13px] text-mute">{door ? "Escáner de ingreso. Sin datos de ventas." : "Ventas, evento, lotes y asistentes."}</p>
        </div>
        <form onSubmit={onSubmit} className="card mt-8 grid gap-4 p-5">
          <input type="hidden" name="area" value={area} />
          <label className="grid gap-1.5">
            <span className="text-[12px] font-semibold text-mute">{door ? "Tu nombre o puesto" : "Tu nombre"}</span>
            <span className="relative">
              <UserRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-dim" />
              <input name="name" required minLength={2} maxLength={40} autoComplete="nickname" placeholder={door ? "Ej: Puerta 1 · Sofi" : "Ej: Juan Pablo"} className="input pl-11" />
            </span>
          </label>
          <label className="grid gap-1.5">
            <span className="text-[12px] font-semibold text-mute">Clave</span>
            <span className="relative">
              <KeyRound className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-dim" />
              <input name="code" type="password" required autoComplete="current-password" className="input pl-11" />
            </span>
          </label>
          {state.error && <p role="alert" className="text-[13px] text-err">{state.error}</p>}
          <button disabled={pending} className="btn btn-gold mt-1 w-full">{pending ? <Loader2 className="size-4 animate-spin" /> : null} Entrar</button>
          {demoHint && <p className="rounded-xl border border-gold/25 bg-gold/[0.06] px-3.5 py-2.5 text-[12px] leading-snug text-cream/85">Modo demo · clave de prueba: <b className="text-gold-hi">{demoHint}</b></p>}
        </form>
        <p className="mt-5 text-center text-[11.5px] text-dim">Sesión de 12 horas en este dispositivo.</p>
      </div>
    </main>
  );
}
