"use client";
import { useState } from "react";
import { resetSimulation, type ActionState } from "@/app/admin/actions";
import { FormMsg, Submit, useFormAction } from "./Fields";

/** Doble confirmación: abrir + escribir RESETEAR. */
export function ResetForm() {
  const [state, onSubmit, pending] = useFormAction(resetSimulation, {});
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost h-11 border-err/50 px-5 text-err">Resetear datos de prueba</button>;
  return (
    <form onSubmit={onSubmit} className="grid gap-3 rounded-2xl border border-err/40 bg-err/[0.05] p-4">
      <p className="text-[13px]">Se borran <b>todas</b> las órdenes simuladas, cortesías y sus QR, y se recalcula el stock. Las compras reales (Mercado Pago) no se tocan. No se puede deshacer.</p>
      <label className="grid gap-1.5 text-[12px] font-semibold text-mute">Escribí RESETEAR para confirmar
        <input name="confirm" autoComplete="off" className="input" />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Submit pending={pending} className="h-11 bg-none px-6 [background:#e5675a]">Borrar datos de prueba</Submit>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-11 px-5">Cancelar</button>
      </div>
      <FormMsg state={state} />
    </form>
  );
}
