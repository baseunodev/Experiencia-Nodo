"use client";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/** Grilla tipo mosaico + visor a pantalla completa. */
export function Gallery({ photos }: { photos: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const nav = (d: number) => setOpen((o) => (o === null ? o : (o + d + photos.length) % photos.length));

  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); if (e.key === "ArrowRight") nav(1); if (e.key === "ArrowLeft") nav(-1); };
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = ""; };
  });

  return (
    <>
      <ul className="columns-2 gap-2 sm:columns-3 lg:gap-3">
        {photos.map((p, n) => (
          <li key={p} className="mb-2 break-inside-avoid lg:mb-3" data-reveal>
            <button type="button" onClick={() => setOpen(n)} aria-label={`Ver foto ${n + 1}`} className="block w-full overflow-hidden rounded-2xl">
              <img src={p} alt="" loading={n < 4 ? "eager" : "lazy"} className="w-full transition-transform duration-700 hover:scale-[1.04]" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div role="dialog" aria-modal="true" aria-label="Visor de fotos" className="fixed inset-0 z-[60] grid place-items-center bg-ink/97 backdrop-blur" onClick={() => setOpen(null)}>
          <img src={photos[open]} alt="" className="max-h-[86svh] max-w-[94vw] rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          <p className="absolute top-5 left-1/2 -translate-x-1/2 text-[12px] tabular-nums text-mute">{open + 1} / {photos.length}</p>
          <button type="button" aria-label="Cerrar" className="absolute right-4 top-3 grid size-11 place-items-center rounded-full border border-line text-cream" onClick={() => setOpen(null)}><X className="size-5" /></button>
          <button type="button" aria-label="Anterior" className="absolute bottom-6 left-6 grid size-12 place-items-center rounded-full border border-line text-cream" onClick={(e) => { e.stopPropagation(); nav(-1); }}><ChevronLeft className="size-5" /></button>
          <button type="button" aria-label="Siguiente" className="absolute bottom-6 right-6 grid size-12 place-items-center rounded-full bg-gold text-ink" onClick={(e) => { e.stopPropagation(); nav(1); }}><ChevronRight className="size-5" /></button>
        </div>
      )}
    </>
  );
}
