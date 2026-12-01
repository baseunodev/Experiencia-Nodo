"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Ticket, UserRound, X, Instagram, ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/BrandMarks";
import { navGroups, type Featured } from "./nav";

/** Barra superior: logo · menús desplegables (desktop) · cuenta · menú móvil. */
export function TopBar({ featured, overlay = false }: { featured: Featured | null; overlay?: boolean }) {
  const groups = navGroups(featured);
  const [scrolled, setScrolled] = useState(!overlay);
  const [sheet, setSheet] = useState(false);
  const [drop, setDrop] = useState<string | null>(null);
  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!overlay) return;
    const on = () => setScrolled(window.scrollY > 24);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [overlay]);

  useEffect(() => {
    document.documentElement.style.overflow = sheet ? "hidden" : "";
    const k = (e: KeyboardEvent) => e.key === "Escape" && (setSheet(false), setDrop(null));
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [sheet]);

  const ticketsHref = featured ? `/eventos/${featured.slug}/entradas` : "/eventos";
  const openDrop = (k: string) => { if (closeT.current) clearTimeout(closeT.current); setDrop(k); };
  const leaveDrop = () => { closeT.current = setTimeout(() => setDrop(null), 140); };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${scrolled || drop ? "border-b border-line bg-ink/85 backdrop-blur-xl" : "border-b border-transparent bg-gradient-to-b from-black/60 to-transparent"}`}
      >
        <div className="wrap flex h-[60px] items-center justify-between gap-4">
          <Link href="/" aria-label="Experiencia NODO, inicio" className="shrink-0"><Logo /></Link>

          {/* Desktop: menús desplegables */}
          <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="Principal">
            {groups.map((g) =>
              g.items ? (
                <div key={g.key} className="relative" onMouseEnter={() => openDrop(g.key)} onMouseLeave={leaveDrop}>
                  <button
                    type="button"
                    aria-expanded={drop === g.key}
                    onClick={() => setDrop(drop === g.key ? null : g.key)}
                    className={`flex h-10 items-center gap-1 rounded-full px-4 text-[13px] font-medium transition-colors ${drop === g.key ? "text-gold-hi" : "text-cream/85 hover:text-cream"}`}
                  >
                    {g.label} <ChevronDown className={`size-3.5 transition-transform ${drop === g.key ? "rotate-180" : ""}`} />
                  </button>
                  {drop === g.key && (
                    <div className="absolute left-1/2 top-[calc(100%+10px)] w-[360px] -translate-x-1/2 rounded-2xl border border-line bg-ink-2/97 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl">
                      {g.items.map((it) => (
                        <Link key={it.label} href={it.href} onClick={() => setDrop(null)} className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-white/[0.04]">
                          {it.img ? <img src={it.img} alt="" className="size-12 rounded-lg object-cover" /> : <span className="grid size-12 place-items-center rounded-lg bg-ink-3"><ArrowRight className="size-4 text-gold" /></span>}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-semibold text-cream">{it.label}</span>
                            {it.desc && <span className="block text-[12px] text-mute">{it.desc}</span>}
                          </span>
                          {it.tag && <span className="chip chip-gold h-6 px-2 text-[9.5px]">{it.tag}</span>}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link key={g.key} href={g.href!} className="flex h-10 items-center rounded-full px-4 text-[13px] font-medium text-cream/85 hover:text-cream">{g.label}</Link>
              ),
            )}
          </nav>

          <div className="flex items-center gap-1.5">
            <Link href={ticketsHref} className="btn btn-gold hidden h-10 px-5 text-[12px] sm:inline-flex"><Ticket className="size-4" /> Entradas</Link>
            <Link href="/mis-accesos" aria-label="Mis accesos" className="grid size-10 place-items-center rounded-full text-cream/90 hover:bg-white/[0.06]"><UserRound className="size-[21px]" strokeWidth={1.7} /></Link>
            <button type="button" aria-label="Abrir menú" onClick={() => setSheet(true)} className="grid size-10 place-items-center rounded-full text-cream hover:bg-white/[0.06] lg:hidden">
              <Menu className="size-[22px]" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </header>

      {/* Móvil: hoja de menú con desplegables */}
      <div
        className={`fixed inset-0 z-50 flex flex-col bg-ink/98 backdrop-blur-2xl transition-[opacity,visibility] duration-300 lg:hidden ${sheet ? "visible opacity-100" : "invisible opacity-0"}`}
        role="dialog" aria-modal="true" aria-label="Menú" aria-hidden={!sheet}
      >
        <div className="wrap flex h-[60px] items-center justify-between">
          <Logo />
          <button type="button" aria-label="Cerrar menú" onClick={() => setSheet(false)} className="grid size-10 place-items-center rounded-full bg-white/[0.06]"><X className="size-5" /></button>
        </div>
        <nav className="wrap flex-1 overflow-y-auto pb-6 pt-2" aria-label="Menú móvil">
          {groups.map((g, i) =>
            g.items ? (
              <details key={g.key} className="group border-b border-line" open={i === 0}>
                <summary className="flex items-center justify-between py-5">
                  <span className="display text-[26px]">{g.label}</span>
                  <ChevronDown className="chev size-5 text-gold transition-transform duration-300" />
                </summary>
                <div className="acc-body grid gap-1 pb-4">
                  {g.items.map((it) => (
                    <Link key={it.label} href={it.href} onClick={() => setSheet(false)} className="flex items-center gap-3 rounded-xl py-2">
                      {it.img && <img src={it.img} alt="" className="size-11 rounded-lg object-cover" />}
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-cream">{it.label}</span>
                        {it.desc && <span className="block text-[12.5px] text-mute">{it.desc}</span>}
                      </span>
                      {it.tag && <span className="chip chip-gold h-6 px-2 text-[9.5px]">{it.tag}</span>}
                    </Link>
                  ))}
                </div>
              </details>
            ) : (
              <Link key={g.key} href={g.href!} onClick={() => setSheet(false)} className="flex items-center justify-between border-b border-line py-5">
                <span className="display text-[26px]">{g.label}</span>
                <ArrowRight className="size-5 text-gold" />
              </Link>
            ),
          )}
        </nav>
        <div className="wrap grid grid-cols-2 gap-2 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <Link href="/mis-accesos" onClick={() => setSheet(false)} className="btn btn-ghost"><UserRound className="size-4" /> Mis accesos</Link>
          <Link href={ticketsHref} onClick={() => setSheet(false)} className="btn btn-gold"><Ticket className="size-4" /> Entradas</Link>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" className="col-span-2 mt-2 flex items-center justify-center gap-2 text-[12px] text-mute"><Instagram className="size-4" /> Instagram</a>
        </div>
      </div>
    </>
  );
}
