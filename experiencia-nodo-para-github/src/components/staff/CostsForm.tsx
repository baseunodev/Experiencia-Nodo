"use client";
import { saveCosts, type ActionState } from "@/app/admin/actions";
import { Field, FormMsg, Submit, Toggle, useFormAction } from "./Fields";

const fmt = (n: number) => Math.round(n).toLocaleString("es-AR");

export function CostsForm({ ev }: { ev: { id: string; cost_venue: number; cost_production: number; cost_marketing: number; cost_operations: number; costs_are_reference: boolean } }) {
  const [state, onSubmit, pending] = useFormAction(saveCosts, {});
  const money = "input tabular-nums";
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="id" value={ev.id} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Venue ($)"><input name="cost_venue" inputMode="numeric" defaultValue={fmt(ev.cost_venue)} className={money} /></Field>
        <Field label="Producción técnica ($)"><input name="cost_production" inputMode="numeric" defaultValue={fmt(ev.cost_production)} className={money} /></Field>
        <Field label="Marketing / audiovisual ($)"><input name="cost_marketing" inputMode="numeric" defaultValue={fmt(ev.cost_marketing)} className={money} /></Field>
        <Field label="Operación / otros ($)"><input name="cost_operations" inputMode="numeric" defaultValue={fmt(ev.cost_operations)} className={money} /></Field>
      </div>
      <Toggle name="costs_are_reference" label="Son costos de referencia" hint="Marcalo mientras no estén cotizados. Se muestra como aviso en el resumen." defaultChecked={ev.costs_are_reference} />
      <div className="flex flex-wrap items-center gap-3">
        <Submit pending={pending} className="h-11 px-6">Guardar costos</Submit>
        <FormMsg state={state} />
      </div>
    </form>
  );
}
