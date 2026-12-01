import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { PyramidMark } from "@/components/brand/BrandMarks";

/** Cabecera compacta del flujo de compra. */
export function FlowHeader({ back, backLabel, title, sub }: { back: string; backLabel: string; title: string; sub: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur-xl">
      <div className="wrap flex h-[60px] items-center gap-3">
        <Link href={back} aria-label={backLabel} className="grid size-10 place-items-center rounded-full border border-line text-cream hover:border-gold/60"><ArrowLeft className="size-[18px]" /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{title}</p>
          <p className="truncate text-[11.5px] text-mute">{sub}</p>
        </div>
        <Link href="/" aria-label="Inicio"><PyramidMark className="h-6 w-7" /></Link>
      </div>
    </header>
  );
}

/** Pasos: 1 Entradas · 2 Datos · 3 Pago */
export function Steps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="flex items-center gap-2 text-[12px] font-semibold" aria-label="Pasos de compra">
      {["Entradas", "Datos", "Pago"].map((s, n) => (
        <li key={s} className="flex items-center gap-2" aria-current={n === current ? "step" : undefined}>
          <span className={`grid size-6 place-items-center rounded-full text-[11px] ${n < current ? "bg-gold/20 text-gold" : n === current ? "bg-gold text-ink" : "border border-line text-dim"}`}>
            {n < current ? <Check className="size-3.5" /> : n + 1}
          </span>
          <span className={n <= current ? "text-cream" : "text-dim"}>{s}</span>
          {n < 2 && <span className="mx-1 h-px w-6 bg-line" />}
        </li>
      ))}
    </ol>
  );
}
