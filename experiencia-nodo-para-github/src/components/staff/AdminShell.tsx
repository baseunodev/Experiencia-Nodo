import Link from "next/link";
import { LogOut, ScanLine } from "lucide-react";
import { PyramidMark } from "@/components/brand/BrandMarks";
import { logoutAction } from "@/lib/staff-actions";
import { DEMO } from "@/lib/demo";
import type { Session } from "@/lib/auth";
import type { AdminEventListItem } from "@/lib/admin";
import { EventSelect } from "./EventSelect";

const TABS = [
  { href: "/admin", key: "resumen", label: "Resumen" },
  { href: "/admin/evento", key: "evento", label: "Evento" },
  { href: "/admin/lotes", key: "lotes", label: "Lotes y cortesías" },
  { href: "/admin/ordenes", key: "ordenes", label: "Órdenes" },
  { href: "/admin/sistema", key: "sistema", label: "Sistema" },
] as const;
export type AdminTab = (typeof TABS)[number]["key"];

export function AdminShell({ s, tab, events, current, children }: {
  s: Session; tab: AdminTab; events: AdminEventListItem[]; current: AdminEventListItem | null; children: React.ReactNode;
}) {
  const q = current ? `?e=${current.id}` : "";
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/92 backdrop-blur-xl">
        <div className="wrap flex h-[60px] items-center gap-3">
          <Link href={`/admin${q}`} className="flex shrink-0 items-center gap-2.5" aria-label="Panel">
            <PyramidMark className="h-6 w-7" />
            <span className="hidden text-[13px] font-semibold tracking-[0.12em] sm:inline">PANEL NODO</span>
          </Link>
          <div className="min-w-0 flex-1">
            {events.length > 1 ? <EventSelect events={events} current={current?.id ?? null} /> : <p className="truncate text-[13px] font-semibold text-cream/90">{current?.title ?? "Sin eventos"}</p>}
          </div>
          <Link href="/checkin" className="grid size-10 shrink-0 place-items-center rounded-full border border-line text-cream hover:border-gold/60" aria-label="Abrir escáner de puerta" title="Puerta"><ScanLine className="size-[18px]" /></Link>
          <form action={logoutAction}>
            <input type="hidden" name="area" value="admin" />
            <button className="grid size-10 place-items-center rounded-full border border-line text-cream hover:border-gold/60" aria-label={`Salir (${s.name})`} title={`Salir · ${s.name}`}><LogOut className="size-[18px]" /></button>
          </form>
        </div>
        <nav aria-label="Secciones del panel" className="wrap">
          <ul className="rail -mb-px gap-1">
            {TABS.map((t) => (
              <li key={t.key} className="shrink-0">
                <Link href={`${t.href}${q}`} aria-current={t.key === tab ? "page" : undefined}
                  className={`block border-b-2 px-3 pb-3 pt-1 text-[12.5px] font-semibold transition-colors ${t.key === tab ? "border-gold text-cream" : "border-transparent text-mute hover:text-cream"}`}>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {DEMO && (
        <p className="border-b border-gold/20 bg-gold/[0.07] py-2 text-center text-[12px] text-cream/85">
          <b className="text-gold-hi">Modo demo</b> · datos de prueba, los cambios no se guardan hasta conectar la base.
        </p>
      )}
      <main className="wrap pb-24 pt-6 lg:pt-8">{children}</main>
    </>
  );
}

/** Tarjeta de sección del panel */
export function Panel({ title, sub, children, right, className = "" }: { title: string; sub?: string; children: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <section className={`card p-4 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="display-n text-[17px]">{title}</h2>
          {sub && <p className="mt-1 text-[12.5px] text-mute">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Empty() {
  return <p className="card p-6 text-mute">No hay eventos cargados. Creá uno desde la pestaña Evento.</p>;
}
