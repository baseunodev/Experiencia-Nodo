"use client";
import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { saveEvent, createEvent, type ActionState } from "@/app/admin/actions";
import type { AdminEvent } from "@/lib/admin";
import { Field, FormMsg, Submit, Toggle, useFormAction } from "./Fields";

const TZ = "America/Argentina/Buenos_Aires";
/** ISO → "YYYY-MM-DDTHH:mm" en hora Argentina (para datetime-local) */
export function toArtInput(iso: string | null): string {
  if (!iso) return "";
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`;
}

const MODES = [
  ["MISTERIO", "Misterio · solo lista de espera"],
  ["REVELACION", "Revelación · cuenta regresiva"],
  ["VENTA_ACTIVA", "Venta activa"],
  ["AGOTADO", "Agotado"],
  ["ARCHIVO", "Archivo · ya pasó"],
] as const;
const FORMATS = [["NODO_CENTRAL", "Nodo Central"], ["NODO_HOUSE", "Nodo House"], ["UMBRAL", "Umbral"]] as const;

export function EventForm({ ev }: { ev: AdminEvent }) {
  const [state, onSubmit, pending] = useFormAction(saveEvent, {});
  const [faq, setFaq] = useState(ev.faq_json.length ? ev.faq_json : [{ q: "", a: "" }]);
  const set = (i: number, k: "q" | "a", v: string) => setFaq((f) => f.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => setFaq((f) => { const c = [...f]; const j = i + d; if (j < 0 || j >= c.length) return f; [c[i], c[j]] = [c[j], c[i]]; return c; });

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <input type="hidden" name="id" value={ev.id} />
      <input type="hidden" name="faq" value={JSON.stringify(faq.filter((x) => x.q.trim() || x.a.trim()))} />

      <Block title="Datos principales">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Formato"><select name="format" defaultValue={ev.format} className="input">{FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Estado de campaña" hint="Controla qué ve el público y si se puede comprar."><select name="campaign_mode" defaultValue={ev.campaign_mode} className="input">{MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Título"><input name="title" required minLength={2} maxLength={80} defaultValue={ev.title} className="input" /></Field>
          <Field label="Subtítulo"><input name="subtitle" maxLength={120} defaultValue={ev.subtitle ?? ""} className="input" placeholder="Ej: Edición I" /></Field>
          <Field label="Frase corta (opcional)" hint="Dejala vacía si no querés mostrarla."><input name="tagline" maxLength={80} defaultValue={ev.tagline} className="input" /></Field>
          <Field label="Dirección web" hint="No se cambia para no romper links ya compartidos."><input value={`/eventos/${ev.slug}`} readOnly className="input text-mute" /></Field>
        </div>
        <Field label="Descripción" className="mt-3"><textarea name="description" maxLength={1200} rows={3} defaultValue={ev.description ?? ""} className="input h-auto py-3 leading-relaxed" /></Field>
      </Block>

      <Block title="Fecha y lugar">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Fecha y hora (Argentina)"><input name="event_date" type="datetime-local" required defaultValue={toArtInput(ev.event_date)} className="input" /></Field>
          <Field label="Apertura de puertas"><input name="doors_open_label" maxLength={20} defaultValue={ev.doors_open_label ?? ""} className="input" placeholder="Ej: 23:30 HS" /></Field>
          <Field label="Venue"><input name="venue_name" required minLength={2} maxLength={120} defaultValue={ev.venue_name} className="input" /></Field>
          <Field label="Dirección"><input name="venue_address" maxLength={160} defaultValue={ev.venue_address ?? ""} className="input" /></Field>
          <Field label="Ciudad"><input name="city" required maxLength={60} defaultValue={ev.city} className="input" /></Field>
          <Field label="Apertura de venta (cuenta regresiva)" hint="Solo en modo Revelación."><input name="sales_open_at" type="datetime-local" defaultValue={toArtInput(ev.sales_open_at)} className="input" /></Field>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Toggle name="date_to_confirm" label="Fecha a confirmar" hint="Muestra “Fecha a confirmar” en vez de la fecha." defaultChecked={ev.date_to_confirm} />
          <Toggle name="hide_venue_publicly" label="Ocultar venue" hint="Muestra “Locación a confirmar” al público." defaultChecked={ev.hide_venue_publicly} />
        </div>
      </Block>

      <Block title="Aforo y venta">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Aforo total" hint="Incluye entradas vendidas y cortesías."><input name="total_capacity" type="number" min={1} max={100000} required defaultValue={ev.total_capacity} className="input tabular-nums" /></Field>
          <Field label="Cinta superior (ticker)"><input name="ticker_text" maxLength={140} defaultValue={ev.ticker_text ?? ""} className="input" placeholder="Vacío = no se muestra" /></Field>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Toggle name="is_featured" label="Evento destacado en la home" hint="Solo uno a la vez." defaultChecked={ev.is_featured} />
          <Toggle name="promo_field_enabled" label="Campo de código promocional" defaultChecked={ev.promo_field_enabled} />
        </div>
      </Block>

      <Block title="Imagen y extras">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Imagen de portada (URL)" hint="https://… o /fotos/archivo.jpg"><input name="hero_image_url" maxLength={500} defaultValue={ev.hero_image_url ?? ""} className="input" /></Field>
          <Field label="Video de portada (URL)" hint="Opcional, MP4 liviano."><input name="hero_video_url" maxLength={500} defaultValue={ev.hero_video_url ?? ""} className="input" /></Field>
          <Field label="Recap / galería post evento (URL)"><input name="recap_url" maxLength={500} defaultValue={ev.recap_url ?? ""} className="input" /></Field>
        </div>
        <div className="mt-3"><Toggle name="show_foliage_texture" label="Textura atmosférica en la portada" defaultChecked={ev.show_foliage_texture} /></div>
      </Block>

      <Block title="Preguntas frecuentes">
        <ol className="grid gap-3">
          {faq.map((f, i) => (
            <li key={i} className="rounded-xl border border-white/8 bg-ink-3/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-dim">Pregunta {i + 1}</span>
                <span className="flex gap-1">
                  <IconBtn label="Subir" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="size-4" /></IconBtn>
                  <IconBtn label="Bajar" onClick={() => move(i, 1)} disabled={i === faq.length - 1}><ArrowDown className="size-4" /></IconBtn>
                  <IconBtn label="Quitar" onClick={() => setFaq((x) => x.filter((_, n) => n !== i))}><Trash2 className="size-4" /></IconBtn>
                </span>
              </div>
              <input aria-label={`Pregunta ${i + 1}`} value={f.q} onChange={(e) => set(i, "q", e.target.value)} maxLength={200} placeholder="Pregunta" className="input mt-2" />
              <textarea aria-label={`Respuesta ${i + 1}`} value={f.a} onChange={(e) => set(i, "a", e.target.value)} maxLength={1200} rows={2} placeholder="Respuesta" className="input mt-2 h-auto py-3 leading-relaxed" />
            </li>
          ))}
        </ol>
        {faq.length < 20 && <button type="button" onClick={() => setFaq((x) => [...x, { q: "", a: "" }])} className="btn btn-ghost mt-3 h-10 px-4 text-[12px]"><Plus className="size-4" /> Agregar pregunta</button>}
      </Block>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-ink/94 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border">
        <Submit pending={pending} className="h-11 px-7">Guardar evento</Submit>
        <FormMsg state={state} />
      </div>
    </form>
  );
}

export function NewEventForm() {
  const [state, onSubmit, pending] = useFormAction(createEvent, {});
  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Formato"><select name="format" defaultValue="NODO_HOUSE" className="input">{FORMATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Field label="Nombre"><input name="title" required minLength={2} maxLength={80} className="input" placeholder="Ej: Nodo House" /></Field>
        <Field label="Fecha y hora (Argentina)"><input name="event_date" type="datetime-local" required className="input" /></Field>
        <Field label="Aforo"><input name="total_capacity" type="number" min={1} max={100000} required className="input tabular-nums" /></Field>
      </div>
      <p className="text-[12px] text-dim">Se crea en modo Misterio y con la locación oculta: no se publica ni vende hasta que lo cambies.</p>
      <div className="flex flex-wrap items-center gap-3"><Submit pending={pending} className="h-11 px-6">Crear evento</Submit><FormMsg state={state} /></div>
    </form>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="card p-4 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <p className="display-n mb-4 text-[15px]">{title}</p>
      {children}
    </fieldset>
  );
}

function IconBtn({ children, label, onClick, disabled }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-8 place-items-center rounded-full border border-line text-cream/80 hover:border-gold/60 disabled:opacity-30">{children}</button>;
}
