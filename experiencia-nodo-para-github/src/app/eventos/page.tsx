import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { getArchivedEvents } from "@/lib/data";
import { loadFeatured } from "@/lib/site";
import { dateParts, formatEventTime } from "@/lib/format";
import { PageShell } from "@/components/tq/PageShell";
import { NotifyForm } from "@/components/tq/NotifyForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Eventos" };

export default async function Eventos() {
  const [{ event, featured }, archive] = await Promise.all([loadFeatured(), getArchivedEvents()]);
  const dp = event && !event.date_to_confirm ? dateParts(event.event_date) : null;
  const venue = event && !event.hide_venue_publicly && event.venue_name ? event.venue_name : "Locación a confirmar";

  return (
    <PageShell kicker="Tiquetera" title="Eventos" wide>
      <h2 className="label text-mute">Próximos</h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {event && (
          <li data-reveal>
            <Link href={`/eventos/${event.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[22px] border border-line sm:aspect-[16/11]">
              <img src="/fotos/hero-piramide-m.jpg" alt="" className="absolute inset-0 size-full object-cover transition-transform duration-[1.2s] group-hover:scale-[1.04] sm:hidden" />
              <img src="/fotos/hero-piramide.jpg" alt="" className="absolute inset-0 hidden size-full object-cover transition-transform duration-[1.2s] group-hover:scale-[1.04] sm:block" />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,6,5,0.4)_0%,transparent_30%,rgba(7,6,5,0.6)_62%,rgba(7,6,5,0.97)_100%)]" />
              {dp && (
                <div className="absolute left-4 top-4 grid h-[64px] w-[54px] place-items-center rounded-xl bg-ink/80 text-center leading-none backdrop-blur">
                  <div><p className="text-[10px] font-semibold tracking-[0.12em] text-gold">{dp.wd}</p><p className="display-n mt-1 text-[22px]">{dp.day}</p><p className="mt-1 text-[10px] font-semibold tracking-[0.12em] text-mute">{dp.mon}</p></div>
                </div>
              )}
              {event.campaign_mode === "VENTA_ACTIVA" && <span className="chip chip-gold absolute right-4 top-4"><span className="live-dot" /> En venta</span>}
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <div className="min-w-0">
                  <p className="display text-[34px] leading-[0.95]">{event.title}</p>
                  <p className="mt-1.5 text-[12.5px] text-cream/80">{event.subtitle}</p>
                  <p className="mt-2 flex items-center gap-1 text-[12px] text-mute"><MapPin className="size-3.5 text-gold" /> {venue} · {event.city}{dp ? ` · ${formatEventTime(event.event_date)}` : ""}</p>
                </div>
                <div className="shrink-0 text-right">
                  {featured?.priceLabel && <><p className="text-[11px] text-mute">Desde</p><p className="text-[15px] font-semibold">{featured.priceLabel}</p></>}
                  <span className="mt-1.5 inline-grid size-10 place-items-center rounded-full bg-gold text-ink"><ArrowUpRight className="size-5" /></span>
                </div>
              </div>
            </Link>
          </li>
        )}
        <li data-reveal className="relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[22px] border border-line sm:aspect-[16/11]">
          <img src="/fotos/silueta.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-70" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,rgba(7,6,5,0.97)_100%)]" />
          <span className="chip absolute left-4 top-4">Próximamente</span>
          <div className="relative p-5">
            <p className="display text-[34px] leading-[0.95]">Nodo House</p>
            <p className="mt-1.5 text-[12.5px] text-cream/80">Fecha a anunciar · Corrientes</p>
            <div className="mt-4"><NotifyForm targetFormat="NODO_HOUSE" /></div>
          </div>
        </li>
      </ul>

      <h2 className="label mt-14 text-mute">Ediciones anteriores</h2>
      {archive.length ? (
        <ul className="mt-4 grid gap-3">
          {archive.map((a) => (
            <li key={a.id}><Link href={`/eventos/${a.slug}`} className="card flex items-center justify-between p-4"><span className="font-semibold">{a.title}</span><span className="text-[12px] text-mute">{a.subtitle}</span></Link></li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-2xl border border-dashed border-line px-5 py-8 text-center text-[13.5px] text-mute">Edición I en camino. Acá van a quedar las fotos y el recap de cada fecha.</p>
      )}
    </PageShell>
  );
}
