"use client";
import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toPng } from "html-to-image";
import { Download, CalendarDays, MapPin } from "lucide-react";
import { PyramidMark } from "@/components/brand/BrandMarks";

type Pass = { short_code: string; qr_token: string; category_label: string; is_vip: boolean; attendee_name: string; dni_tail: string; status: "VALID" | "USED" | "REVOKED" };
type Ev = { title: string; sub: string; date: string; time: string; city: string; venue: string };

/** Pases digitales: uno por persona, deslizables en móvil, descargables como imagen. */
export function PassCards({ passes, event }: { passes: Pass[]; event: Ev }) {
  const [active, setActive] = useState(0);
  const rail = useRef<HTMLUListElement>(null);
  const onScroll = () => {
    const el = rail.current; if (!el) return;
    setActive(Math.round(el.scrollLeft / (el.firstElementChild as HTMLElement).offsetWidth));
  };
  return (
    <div>
      <ul ref={rail} onScroll={onScroll} className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0">
        {passes.map((p, i) => <li key={p.short_code} className="w-[86%] shrink-0 snap-center sm:w-auto"><PassCard p={p} ev={event} n={i + 1} of={passes.length} /></li>)}
      </ul>
      {passes.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5 sm:hidden" aria-hidden>
          {passes.map((p, i) => <span key={p.short_code} className={`h-1.5 rounded-full transition-all ${i === active ? "w-5 bg-gold" : "w-1.5 bg-white/20"}`} />)}
        </div>
      )}
    </div>
  );
}

function PassCard({ p, ev, n, of }: { p: Pass; ev: Ev; n: number; of: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const used = p.status !== "VALID";

  async function save() {
    if (!ref.current) return;
    setSaving(true);
    try {
      const url = await toPng(ref.current, { pixelRatio: 3, backgroundColor: "#070605", cacheBust: true });
      const a = document.createElement("a");
      a.href = url; a.download = `nodo-acceso-${p.short_code}.png`; a.click();
    } finally { setSaving(false); }
  }

  return (
    <div>
      <div ref={ref} className={`relative overflow-hidden rounded-[26px] border ${p.is_vip ? "border-gold/70" : "border-gold/25"} bg-[linear-gradient(165deg,#1a1510_0%,#0b0907_55%,#070605_100%)]`}>
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[radial-gradient(circle,rgba(216,176,106,0.22),transparent_65%)]" />
        {/* Cabecera */}
        <div className="relative flex items-center justify-between px-5 pt-5">
          <div className="flex items-center gap-2"><PyramidMark className="h-5 w-6" /><span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cream/70">Experiencia NODO</span></div>
          <span className={`chip h-6 px-2.5 text-[9.5px] ${p.is_vip ? "chip-gold" : ""}`}>{p.is_vip ? "VIP" : "Acceso"} {of > 1 ? `${n}/${of}` : ""}</span>
        </div>
        <div className="relative px-5 pt-4">
          <p className="display text-[34px] leading-[0.92]">{ev.title.split(" ")[0]}<br /><span className="gold-text">{ev.title.split(" ").slice(1).join(" ")}</span></p>
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-cream/70">{ev.sub}</p>
          <div className="mt-3 grid gap-1 text-[12.5px] text-cream/85">
            <p className="flex items-center gap-1.5"><CalendarDays className="size-3.5 text-gold" /> {ev.date} · {ev.time}</p>
            <p className="flex items-center gap-1.5"><MapPin className="size-3.5 text-gold" /> {ev.venue} · {ev.city}</p>
          </div>
        </div>
        {/* Troquel */}
        <div className="relative my-5 flex items-center" aria-hidden>
          <span className="-ml-3 size-6 rounded-full bg-ink" />
          <span className="h-px flex-1 border-t border-dashed border-gold/30" />
          <span className="-mr-3 size-6 rounded-full bg-ink" />
        </div>
        {/* QR */}
        <div className="relative px-5 pb-5">
          <div className={`relative mx-auto w-fit rounded-2xl bg-[#f6efe0] p-3.5 ${used ? "opacity-30" : ""}`}>
            <QRCodeSVG value={p.qr_token} size={188} level="M" bgColor="#f6efe0" fgColor="#0b0907" marginSize={0} title={`QR ${p.short_code}`} />
          </div>
          {used && <p className="absolute inset-x-0 top-[38%] text-center display-n text-[22px] text-err">{p.status === "USED" ? "Usado" : "Anulado"}</p>}
          <p className="mt-3 text-center font-mono text-[20px] font-semibold tracking-[0.18em] text-cream">{p.short_code}</p>
          <div className="mt-4 grid gap-3 border-t border-line pt-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-dim">Titular</p>
              <p className="text-[16px] font-semibold leading-tight">{p.attendee_name}</p>
              <p className="mt-0.5 text-[12px] text-mute">DNI ···{p.dni_tail}</p>
            </div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${p.is_vip ? "text-gold-hi" : "text-cream/80"}`}>{p.category_label}</p>
          </div>
        </div>
      </div>
      <button type="button" onClick={save} disabled={saving} className="btn btn-ghost mt-3 h-11 w-full text-[12px]"><Download className="size-4" /> {saving ? "Guardando…" : "Guardar imagen"}</button>
    </div>
  );
}
