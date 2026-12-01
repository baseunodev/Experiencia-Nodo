"use client";
import { useEffect, useTransition, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { saveTier, moveTier, deleteTier, type ActionState } from "@/app/admin/actions";
import type { AdminTier } from "@/lib/admin";
import { formatARS } from "@/lib/format";
import { Field, FormMsg, Submit, Toggle, useFormAction } from "./Fields";

const fmt = (n: number) => Math.round(n).toLocaleString("es-AR");

function TierFields({ t, eventId }: { t?: AdminTier; eventId: string }) {
  return (
    <>
      <input type="hidden" name="id" value={t?.id ?? ""} />
      <input type="hidden" name="event_id" value={eventId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nombre del lote" className="sm:col-span-2"><input name="name" required minLength={2} maxLength={80} defaultValue={t?.name} className="input" placeholder="Ej: GENERAL · LOTE 3" /></Field>
        <Field label="Descripción" className="sm:col-span-2"><input name="description" maxLength={300} defaultValue={t?.description ?? ""} className="input" /></Field>
        <Field label="Precio ($)"><input name="price" required inputMode="numeric" defaultValue={t ? fmt(t.price) : ""} className="input tabular-nums" /></Field>
        <Field label="Stock total" hint={t ? `Mínimo ${t.sold_count + t.held} (vendidas + reservadas).` : undefined}><input name="total_stock" type="number" required min={t ? t.sold_count + t.held : 0} max={100000} defaultValue={t?.total_stock} className="input tabular-nums" /></Field>
        <Field label="Máximo por compra"><input name="max_per_order" type="number" required min={1} max={10} defaultValue={t?.max_per_order ?? 4} className="input tabular-nums" /></Field>
        <Field label="Beneficios (uno por línea)" hint="Se muestran en lotes VIP."><textarea name="benefits" rows={3} defaultValue={t?.benefits.join("\n")} className="input h-auto py-3" /></Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Toggle name="is_active" label="Activo (a la venta)" defaultChecked={t?.is_active ?? false} />
        <Toggle name="is_vip" label="Es VIP" defaultChecked={t?.is_vip} />
        <Toggle name="auto_activate_next" label="Al agotarse, activar el siguiente" hint="Activa el próximo lote no VIP por orden." defaultChecked={t?.auto_activate_next ?? true} />
        <Toggle name="show_price_when_upcoming" label="Mostrar precio antes de habilitarse" defaultChecked={t?.show_price_when_upcoming ?? true} />
      </div>
    </>
  );
}

export function TierCard({ t, eventId, first, last }: { t: AdminTier; eventId: string; first: boolean; last: boolean }) {
  const [state, onSubmit, saving] = useFormAction(saveTier, {});
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionState>) => start(async () => { const r = await fn(); setMsg(r.error ?? ""); });
  const state_ = t.available <= 0 && t.sold_count > 0 ? "Agotado" : t.is_active ? "Activo" : t.sold_count ? "Pausado" : "Próximo";
  return (
    <li className="card overflow-hidden">
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1">
            <p className={`display-n truncate text-[15px] ${t.is_vip ? "text-gold-hi" : ""}`}>{t.name}</p>
            <p className="mt-1 text-[12.5px] text-mute tabular-nums">{formatARS(t.price)} · {t.sold_count}/{t.total_stock} vendidas · {t.available} disp.{t.held ? ` · ${t.held} en reserva` : ""}</p>
          </div>
          <span className={`chip shrink-0 ${t.is_active ? "chip-gold" : "text-mute"}`}>{state_}</span>
          <ChevronDown className="size-5 shrink-0 text-mute transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-4 sm:p-5">
          <form onSubmit={onSubmit} className="grid gap-3">
            <TierFields t={t} eventId={eventId} />
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Submit pending={saving} className="h-11 px-6">Guardar lote</Submit>
              <button type="button" disabled={first || pending} onClick={() => run(() => moveTier(t.id, -1))} className="btn btn-ghost h-11 px-3" aria-label="Subir lote"><ArrowUp className="size-4" /></button>
              <button type="button" disabled={last || pending} onClick={() => run(() => moveTier(t.id, 1))} className="btn btn-ghost h-11 px-3" aria-label="Bajar lote"><ArrowDown className="size-4" /></button>
              {t.sold_count === 0 && t.held === 0 && (
                <button type="button" disabled={pending} onClick={() => { if (confirm(`¿Borrar el lote "${t.name}"?`)) run(() => deleteTier(t.id)); }} className="btn btn-ghost h-11 px-3 text-err" aria-label="Borrar lote"><Trash2 className="size-4" /></button>
              )}
              <FormMsg state={state} />
              {msg && <p role="alert" className="text-[13px] text-err">{msg}</p>}
            </div>
          </form>
        </div>
      </details>
    </li>
  );
}

export function NewTier({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false);
  const [state, onSubmit, pending] = useFormAction(saveTier, {});
  const [done, setDone] = useState("");
  useEffect(() => { if (state.ok) { setOpen(false); setDone(state.msg ?? ""); } }, [state]);
  if (!open && done) return <div className="flex items-center gap-3"><button type="button" onClick={() => { setDone(""); setOpen(true); }} className="btn btn-ghost h-11 flex-1 border-dashed"><Plus className="size-4" /> Nuevo lote</button><span className="text-[13px] text-gold-hi">{done}</span></div>;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost h-11 w-full border-dashed"><Plus className="size-4" /> Nuevo lote</button>;
  return (
    <form onSubmit={onSubmit} className="card grid gap-3 p-4 sm:p-5">
      <p className="display-n text-[15px]">Nuevo lote</p>
      <TierFields eventId={eventId} />
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Submit pending={pending} className="h-11 px-6">Crear lote</Submit>
        <button type="button" onClick={() => setOpen(false)} className="btn btn-ghost h-11 px-5">Cancelar</button>
        <FormMsg state={state} />
      </div>
    </form>
  );
}
