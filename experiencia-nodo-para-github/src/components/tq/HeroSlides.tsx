"use client";
import { useCallback, useEffect, useState } from "react";

export type Slide = { m: string; d: string; cap?: string };

/** Hero a pantalla completa: fotos en fundido con barras tipo historias. Tocar izquierda/derecha para navegar. */
export function HeroSlides({ slides, children, dur = 6000 }: { slides: Slide[]; children: React.ReactNode; dur?: number }) {
  const [i, setI] = useState(0);
  const [k, setK] = useState(0); // reinicia la animación de la barra
  const go = useCallback((n: number) => { setI((n + slides.length) % slides.length); setK((x) => x + 1); }, [slides.length]);

  useEffect(() => {
    const t = setTimeout(() => go(i + 1), dur);
    return () => clearTimeout(t);
  }, [i, k, dur, go]);

  return (
    <section className="grain relative h-[88svh] min-h-[560px] w-full overflow-hidden bg-ink lg:h-[92svh]" aria-roledescription="carrusel" aria-label="Lo que vas a vivir">
      {slides.map((s, n) => (
        <div key={s.m} className={`slide ${n === i ? "on" : ""}`} aria-hidden={n !== i}>
          <picture>
            <source media="(min-width: 768px)" srcSet={s.d} />
            <img src={s.m} alt="" fetchPriority={n === 0 ? "high" : "auto"} loading={n === 0 ? "eager" : "lazy"} />
          </picture>
        </div>
      ))}
      {/* viñeta para lectura */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,6,5,0.55)_0%,transparent_22%,transparent_42%,rgba(7,6,5,0.72)_68%,#070605_100%)]" />

      {/* barras de progreso */}
      <div className="wrap absolute inset-x-0 top-[68px] z-10 flex gap-1.5" aria-hidden>
        {slides.map((s, n) => (
          <span key={s.m} className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/20">
            <span key={`${n}-${k}`} style={{ ["--dur" as string]: `${dur}ms` }} className={`bar-fill block h-full bg-cream ${n === i ? "run" : n < i ? "done" : ""}`} />
          </span>
        ))}
      </div>
      {slides[i]?.cap && <p className="wrap absolute inset-x-0 top-[80px] z-10 text-right text-[10px] uppercase tracking-[0.16em] text-cream/55">{slides[i].cap}</p>}

      {/* zonas táctiles */}
      <button type="button" aria-label="Foto anterior" onClick={() => go(i - 1)} className="absolute inset-y-0 left-0 z-[5] w-1/3 cursor-w-resize" />
      <button type="button" aria-label="Foto siguiente" onClick={() => go(i + 1)} className="absolute inset-y-0 right-0 z-[5] w-1/3 cursor-e-resize" />

      <div className="absolute inset-x-0 bottom-0 z-10">{children}</div>
    </section>
  );
}
