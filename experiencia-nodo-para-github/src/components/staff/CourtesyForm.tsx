"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, ExternalLink, Minus, Plus, Send } from "lucide-react";
import { issueCourtesy, type ActionState } from "@/app/admin/actions";
import { Field, FormMsg, Submit, useFormAction } from "./Fields";

const CATS = ["CORTESÍA GENERAL", "CORTESÍA VIP", "PRENSA / STAFF"] as const;

/** Emite accesos reales a $0 (cuentan para el aforo). Un nombre por acceso, sin DNI. */
export function CourtesyForm({ eventId, free }: { eventId: string; free: number }) {
  const [state, onSubmit, pending] = useFormAction(issueCourtesy, {});
  const form = useRef<HTMLFormElement>(null);
  // Emitido: limpiar para no emitir dos veces lo mismo.
  useEffect(() => { if (state.ok) { form.current?.reset(); setQty(1); } }, [state]);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const url = state.link ? (typeof window !== "undefined" ? window.location.origin : "") + state.link : "";
  return (
    <div className="grid gap-4">
      <form ref={form} onSubmit={onSubmit} className="grid gap-3">
        <input type="hidden" name="event_id" value={eventId} />
        <input type="hidden" name="qty" value={qty} />
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <Field label="Categoría"><select name="category" className="input">{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Cantidad">
            <span className="flex h-12 items-center gap-1 rounded-xl border border-white/10 bg-ink-3 px-1.5">
              <button type="button" aria-label="Menos" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-9 place-items-center rounded-lg text-cream hover:bg-white/5"><Minus className="size-4" /></button>
              <span className="w-8 text-center font-semibold tabular-nums">{qty}</span>
              <button type="button" aria-label="Más" onClick={() => setQty((q) => Math.min(20, Math.max(1, Math.min(q + 1, free))))} className="grid size-9 place-items-center rounded-lg text-cream hover:bg-white/5"><Plus className="size-4" /></button>
            </span>
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: qty }, (_, i) => (
            <Field key={i} label={`Nombre y apellido · acceso ${i + 1}`}><input name={`name_${i}`} required minLength={3} maxLength={80} autoComplete="off" className="input" /></Field>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email (opcional)"><input name="email" type="email" maxLength={120} className="input" /></Field>
          <Field label="Teléfono (opcional)"><input name="phone" type="tel" maxLength={30} className="input" /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Submit pending={pending} className="h-11 px-6">Emitir {qty === 1 ? "acceso" : `${qty} accesos`}</Submit>
          <span className="text-[12px] text-dim">Quedan {free} lugares de aforo.</span>
        </div>
        <FormMsg state={state} />
      </form>
      {state.ok && state.link && (
        <div className="rounded-2xl border border-gold/35 bg-gold/[0.07] p-4">
          <p className="text-[13px] font-semibold">Pase listo para enviar</p>
          <p className="mt-1 break-all text-[12px] text-mute">{url}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={state.link} target="_blank" rel="noreferrer" className="btn btn-gold h-10 px-4 text-[12px]"><ExternalLink className="size-4" /> Abrir pase</a>
            <button type="button" onClick={() => { navigator.clipboard?.writeText(url).then(() => setCopied(true)); }} className="btn btn-ghost h-10 px-4 text-[12px]"><Copy className="size-4" /> {copied ? "Copiado" : "Copiar link"}</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Tu acceso a Experiencia NODO: ${url}`)}`} target="_blank" rel="noreferrer" className="btn btn-ghost h-10 px-4 text-[12px]"><Send className="size-4" /> WhatsApp</a>
          </div>
        </div>
      )}
    </div>
  );
}
