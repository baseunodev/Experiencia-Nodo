"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, Lock } from "lucide-react";
import type { PublicTier } from "@/lib/types";
import { formatARS } from "@/lib/format";

/** Selección de entradas por lote + barra fija de compra. "Continuar" reserva el stock 10 min y pasa al checkout. */
export function TicketPicker({ tiers, eventId }: { tiers: PublicTier[]; eventId: string }) {
  const router = useRouter();
  const [qty, setQty] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { items, amount } = useMemo(() => {
    let items = 0, amount = 0;
    for (const t of tiers) { const q = qty[t.id] ?? 0; items += q; amount += q * (t.price ?? 0); }
    return { items, amount };
  }, [qty, tiers]);
  const change = (t: PublicTier, d: number) => {
    setErr("");
    setQty((s) => ({ ...s, [t.id]: Math.min(t.max_selectable, Math.max(0, (s[t.id] ?? 0) + d)) }));
  };

  async function next() {
    setBusy(true); setErr("");
    try {
      const items = Object.entries(qty).filter(([, q]) => q > 0).map(([tier_id, quantity]) => ({ tier_id, quantity }));
      const r = await fetch("/api/checkout/reserve", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event_id: eventId, items }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.token) throw new Error(d.error ?? "No pudimos reservar.");
      router.push(`/checkout/${d.token}`);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); setBusy(false); }
  }

  return (
    <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-10">
      <ul className="grid gap-3">
        {tiers.map((t) => <li key={t.id}><TierCard t={t} q={qty[t.id] ?? 0} onChange={(d) => change(t, d)} /></li>)}
      </ul>

      {/* Resumen (desktop) */}
      <aside className="hidden lg:block">
        <div className="card sticky top-24 p-6">
          <p className="label text-gold">Resumen</p>
          <ul className="mt-4 grid gap-2 text-[14px]">
            {tiers.filter((t) => (qty[t.id] ?? 0) > 0).map((t) => (
              <li key={t.id} className="flex justify-between gap-3"><span>{qty[t.id]} × {t.name}</span><span className="text-cream">{formatARS((t.price ?? 0) * qty[t.id])}</span></li>
            ))}
            {items === 0 && <li className="text-mute">Todavía no elegiste entradas.</li>}
          </ul>
          <div className="mt-5 flex items-end justify-between border-t border-line pt-4">
            <span className="text-mute">Total</span><span className="display-n text-[30px]">{formatARS(amount)}</span>
          </div>
          <button type="button" disabled={!items || busy} onClick={next} className="btn btn-gold mt-5 w-full">{busy ? "Reservando…" : "Continuar"}</button>
          {err ? <p className="mt-3 text-[12.5px] text-err" role="alert">{err}</p> : <p className="mt-3 text-[11.5px] text-dim">Al continuar te guardamos las entradas por 10 minutos.</p>}
        </div>
      </aside>

      {/* Barra fija (móvil) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/94 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        {err && <p className="wrap pt-3 text-[12.5px] text-err" role="alert">{err}</p>}
        <div className="wrap flex h-[76px] items-center justify-between gap-3">
          <div aria-live="polite">
            <p className="text-[11px] text-mute">{items ? `${items} ${items === 1 ? "entrada" : "entradas"}` : "Elegí tus entradas"}</p>
            <p className="display-n text-[24px] tabular-nums">{formatARS(amount)}</p>
          </div>
          <button type="button" disabled={!items || busy} onClick={next} className="btn btn-gold px-8">{busy ? "Reservando…" : "Continuar"}</button>
        </div>
      </div>
    </div>
  );
}

function TierCard({ t, q, onChange }: { t: PublicTier; q: number; onChange: (d: number) => void }) {
  const active = t.state === "ACTIVE";
  const sel = q > 0;
  const ring = t.state === "SOLD_OUT" ? "border-line opacity-50"
    : !active ? "border-line"
    : sel ? "border-gold shadow-[0_0_0_1px_rgba(216,176,106,0.6),0_20px_50px_-25px_rgba(216,176,106,0.45)]"
    : t.is_vip ? "border-gold/45" : "border-white/10";
  return (
    <article aria-label={t.name} className={`relative overflow-hidden rounded-[20px] border bg-ink-2 p-4 transition-all duration-300 sm:p-5 ${ring} ${t.is_vip && active ? "bg-[radial-gradient(120%_80%_at_100%_0%,rgba(216,176,106,0.14),transparent_55%)]" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`display-n text-[16.5px] ${t.is_vip && active ? "text-gold-hi" : ""}`}>{t.name}</h3>
          {t.description && <p className="mt-1.5 text-[13px] leading-snug text-mute">{t.description}</p>}
        </div>
        <State t={t} />
      </div>
      {t.is_vip && t.benefits.length > 0 && (
        <ul className="mt-3 grid gap-1.5">
          {t.benefits.map((b) => <li key={b} className="flex items-center gap-2 text-[13px] text-cream/85"><Check className="size-3.5 text-gold" /> {b}</li>)}
        </ul>
      )}
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
        <div>
          {t.price !== null
            ? <p className={`display-n text-[24px] tabular-nums ${t.state === "SOLD_OUT" ? "text-dim line-through" : active ? "text-cream" : "text-mute"}`}>{formatARS(t.price)}</p>
            : <p className="text-[13px] font-semibold text-mute">Precio a anunciar</p>}
          {!active && t.state === "UPCOMING" && <p className="text-[11.5px] text-dim">Se habilita al agotarse el lote anterior</p>}
        </div>
        {active ? (
          <div className="flex items-center gap-1">
            <Step label={`Quitar ${t.name}`} disabled={q === 0} onClick={() => onChange(-1)}><Minus className="size-4" /></Step>
            <span className="w-9 text-center text-[18px] font-semibold tabular-nums">{q}</span>
            <Step label={`Agregar ${t.name}`} disabled={q >= t.max_selectable} onClick={() => onChange(1)} primary><Plus className="size-4" /></Step>
          </div>
        ) : (
          <span className="grid size-10 place-items-center rounded-full border border-line text-dim"><Lock className="size-4" /></span>
        )}
      </div>
    </article>
  );
}

function State({ t }: { t: PublicTier }) {
  if (t.state === "SOLD_OUT") return <span className="chip shrink-0">Agotado</span>;
  if (t.state === "UPCOMING") return <span className="chip shrink-0 text-mute">Próximamente</span>;
  if (t.state === "PAUSED") return <span className="chip shrink-0 text-mute">Pausado</span>;
  if (t.low_stock) return <span className="chip chip-gold shrink-0"><span className="live-dot" /> Últimas</span>;
  if (t.is_vip) return <span className="chip chip-gold shrink-0">Cupo limitado</span>;
  return <span className="chip chip-gold shrink-0">En venta</span>;
}

function Step({ children, label, disabled, onClick, primary }: { children: React.ReactNode; label: string; disabled: boolean; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className={`grid size-10 place-items-center rounded-full transition active:scale-90 disabled:opacity-30 ${primary ? "bg-gold text-ink hover:bg-gold-hi" : "border border-white/15 text-cream hover:border-gold/60"}`}>
      {children}
    </button>
  );
}
