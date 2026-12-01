import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, ScanLine, Sun, UsersRound } from "lucide-react";
import { getOrderPasses } from "@/lib/orders";
import { formatARS, formatEventDate, formatEventTime } from "@/lib/format";
import { FlowHeader } from "@/components/tq/Flow";
import { PassCards } from "@/components/tq/PassCards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu acceso", robots: { index: false, follow: false }, referrer: "no-referrer" };
type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ nuevo?: string }> };

export default async function AccesoPage({ params, searchParams }: Props) {
  const { token } = await params;
  const isNew = (await searchParams).nuevo === "1";
  const o = await getOrderPasses(decodeURIComponent(token));
  if (!o) notFound();
  const { event } = o;
  const date = event.date_to_confirm ? "Fecha a confirmar" : formatEventDate(event.event_date);
  const time = event.doors_open_label ?? formatEventTime(event.event_date);
  const venue = !event.hide_venue_publicly && event.venue_name ? event.venue_name : "Locación a confirmar";
  const sim = process.env.NEXT_PUBLIC_SIMULATION_MODE !== "false";

  return (
    <>
      <FlowHeader back="/mis-accesos" backLabel="Mis accesos" title={o.passes.length === 1 ? "Tu acceso" : `Tus ${o.passes.length} accesos`} sub={`${event.title} · ${date}`} />
      <main className="wrap max-w-[880px] pb-16 pt-6 lg:pt-10">
        {isNew && (
          <div className="rise mb-6 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold/[0.07] p-4">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-gold" />
            <div>
              <p className="font-semibold text-cream">¡Listo, {o.buyer_name.split(" ")[0]}! Tu compra está confirmada.</p>
              <p className="mt-0.5 text-[13px] text-mute">Guardá tus QR en el celu. También los encontrás en Mis accesos con tu email y tu nombre.{sim ? " (Compra simulada, sin cobro.)" : ""}</p>
            </div>
          </div>
        )}

        <PassCards
          passes={o.passes}
          event={{ title: event.title, sub: event.subtitle ?? "", date, time, city: event.city, venue }}
        />

        <section className="mt-10 grid gap-3 sm:grid-cols-3" aria-label="Cómo ingresar">
          {[
            { Icon: Sun, t: "Subí el brillo", d: "Así el QR se lee rápido en puerta." },
            { Icon: UsersRound, t: "Uno por persona", d: "Cada QR tiene el nombre de quien entra." },
            { Icon: ScanLine, t: "Un solo uso", d: "Cada QR se valida una vez." },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="card flex items-start gap-3 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ink-3 text-gold"><Icon className="size-[18px]" /></span>
              <div><p className="text-[14px] font-semibold">{t}</p><p className="text-[12.5px] text-mute">{d}</p></div>
            </div>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-[13px] text-mute">
          <span>Total {formatARS(o.total)} · {o.passes.length} {o.passes.length === 1 ? "acceso" : "accesos"}</span>
          <div className="flex gap-2">
            <Link href={`/eventos/${event.slug}`} className="btn btn-ghost h-10 px-4 text-[12px]">Ver evento</Link>
            <Link href="/mis-accesos" className="btn btn-ghost h-10 px-4 text-[12px]">Mis accesos</Link>
          </div>
        </div>
      </main>
    </>
  );
}
