import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requirePage } from "@/lib/auth";
import { getAdminEvent, pickEvent } from "@/lib/admin";
import { AdminShell, Panel } from "@/components/staff/AdminShell";
import { EventForm, NewEventForm } from "@/components/staff/EventForm";

export const metadata: Metadata = { title: "Evento · Panel", robots: { index: false, follow: false } };

export default async function AdminEvento({ searchParams }: { searchParams: Promise<{ e?: string; nuevo?: string }> }) {
  const s = await requirePage("admin");
  const { e, nuevo } = await searchParams;
  const { events, current } = await pickEvent(e);
  const ev = current ? await getAdminEvent(current.id) : null;
  return (
    <AdminShell s={s} tab="evento" events={events} current={current}>
      {nuevo && <p role="status" className="mb-4 rounded-xl border border-gold/30 bg-gold/[0.07] px-4 py-3 text-[13px]">Evento creado. Completá los datos y sumá lotes en <b>Lotes y cortesías</b>.</p>}
      {ev && (
        <>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="label text-gold">Editor del evento</p><h1 className="display-n mt-2 text-[24px]">{ev.title}</h1></div>
            <Link href={`/eventos/${ev.slug}`} target="_blank" className="btn btn-ghost h-10 px-4 text-[12px]">Ver página pública <ArrowUpRight className="size-4" /></Link>
          </div>
          <EventForm key={ev.id} ev={ev} />
        </>
      )}
      <Panel title="Crear evento nuevo" sub="Por ejemplo, la primera fecha de Nodo House." className="mt-8"><NewEventForm /></Panel>
    </AdminShell>
  );
}
