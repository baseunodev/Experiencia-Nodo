import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, ShieldCheck, FlaskConical } from "lucide-react";
import { getEventBySlug, getPublicTiers } from "@/lib/data";
import { formatEventDate } from "@/lib/format";
import { FlowHeader, Steps } from "@/components/tq/Flow";
import { TicketPicker } from "@/components/tq/TicketPicker";
import { NotifyForm } from "@/components/tq/NotifyForm";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEventBySlug((await params).slug);
  return { title: e ? `Entradas · ${e.title}` : "Entradas" };
}

export default async function EntradasPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const selling = event.campaign_mode === "VENTA_ACTIVA";
  const tiers = selling ? await getPublicTiers(event.id) : [];
  const date = event.date_to_confirm ? "Fecha a confirmar" : formatEventDate(event.event_date);
  const venue = !event.hide_venue_publicly && event.venue_name ? event.venue_name : "Locación a confirmar";
  const sim = process.env.NEXT_PUBLIC_SIMULATION_MODE !== "false";

  return (
    <>
      <FlowHeader back={`/eventos/${event.slug}`} backLabel="Volver al evento" title={event.title} sub={`${date} · ${event.city}`} />

      <main className="wrap pb-[calc(110px+env(safe-area-inset-bottom))] pt-6 lg:pb-20 lg:pt-10">
        <Steps current={0} />

        <div className="mt-6 flex items-end justify-between gap-4">
          <h1 className="display text-[clamp(34px,9vw,64px)]">Elegí tus<br /><span className="gold-text">entradas</span></h1>
        </div>

        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] text-mute">
          <li className="flex items-center gap-1.5"><CalendarDays className="size-4 text-gold" /> {date}</li>
          <li className="flex items-center gap-1.5"><MapPin className="size-4 text-gold" /> {venue}</li>
          <li className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-gold" /> +18 · QR personal + DNI</li>
        </ul>

        {sim && (
          <p className="mt-5 flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/[0.06] px-3.5 py-3 text-[12.5px] leading-snug text-gold-hi">
            <FlaskConical className="mt-0.5 size-4 shrink-0" /> Modo prueba: precios y lotes son datos de ejemplo. No se realizan cobros.
          </p>
        )}

        <div className="mt-6">
          {selling && tiers.length > 0 ? (
            <TicketPicker tiers={tiers} eventId={event.id} />
          ) : (
            <div className="card grid justify-items-start gap-4 p-6">
              <p className="display-n text-[20px]">La venta todavía no está abierta</p>
              <p className="text-[14px] text-mute">Dejá tu email y te avisamos cuando se habiliten las entradas.</p>
              <NotifyForm targetFormat="NODO_CENTRAL" eventId={event.id} />
            </div>
          )}
        </div>

        <p className="mt-8 text-[12px] leading-relaxed text-dim">
          Cada entrada genera un QR personal e intransferible que se valida una sola vez en puerta. Al continuar aceptás los <Link href="/terminos" className="underline underline-offset-2">términos y condiciones</Link>.
        </p>
      </main>
    </>
  );
}
