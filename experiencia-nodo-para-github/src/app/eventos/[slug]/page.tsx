import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronDown, MapPin, ShieldCheck, Share2, Ticket, Music2, Clock, CircleHelp, Info } from "lucide-react";
import { getEventBySlug, getPublicTiers } from "@/lib/data";
import { formatEventDate, formatEventTime } from "@/lib/format";
import { loadFeatured, minPrice } from "@/lib/site";
import { formatARS } from "@/lib/format";
import { PyramidMark } from "@/components/brand/BrandMarks";
import { TopBar } from "@/components/tq/TopBar";
import { Footer } from "@/components/tq/Footer";
import { Reveal } from "@/components/tq/Reveal";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEventBySlug((await params).slug);
  return e ? { title: `${e.title} · ${e.subtitle ?? ""}`, description: e.description ?? e.tagline } : { title: "Evento no encontrado" };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const { featured } = await loadFeatured();
  const selling = event.campaign_mode === "VENTA_ACTIVA";
  const tiers = selling ? await getPublicTiers(event.id) : [];
  const from = minPrice(tiers);
  const ticketsHref = `/eventos/${event.slug}/entradas`;
  const date = event.date_to_confirm ? "Fecha a confirmar" : formatEventDate(event.event_date);
  const doors = event.doors_open_label ?? formatEventTime(event.event_date);
  const venueKnown = !event.hide_venue_publicly && !!event.venue_name;

  return (
    <>
      <TopBar featured={featured} overlay />
      <main className="pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0">
        {/* Portada */}
        <section className="grain relative h-[64svh] min-h-[440px] overflow-hidden lg:h-[72svh]">
          <picture>
            <source media="(min-width: 768px)" srcSet="/fotos/hero-piramide.jpg" />
            <img src="/fotos/hero-piramide-m.jpg" alt="" className="size-full object-cover object-[50%_30%]" fetchPriority="high" />
          </picture>
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,6,5,0.5)_0%,transparent_25%,transparent_55%,#070605_100%)]" />
          <p className="wrap absolute inset-x-0 top-[72px] text-right text-[10px] uppercase tracking-[0.16em] text-cream/55">Render conceptual · escenografía</p>
        </section>

        <div className="wrap relative -mt-36 lg:grid lg:grid-cols-[1fr_380px] lg:gap-12">
          <div>
            <div className="rise flex flex-wrap gap-2">
              {selling && <span className="chip chip-gold"><span className="live-dot" /> En venta</span>}
              <span className="chip">+18</span>
            </div>
            <h1 className="display rise mt-4 text-[clamp(48px,13vw,120px)]" style={{ ["--d" as string]: ".1s" }}>
              Nodo<br /><span className="gold-text">Central</span>
            </h1>
            <p className="rise mt-3 text-[14px] font-semibold uppercase tracking-[0.14em] text-cream/80" style={{ ["--d" as string]: ".2s" }}>{event.subtitle}</p>
            <div className="rise mt-4 flex items-center justify-between gap-3" style={{ ["--d" as string]: ".3s" }}>
              <p className="flex items-center gap-2 text-[13px] text-mute"><PyramidMark className="h-4 w-[18px]" /> Por <span className="font-semibold text-cream">Experiencia NODO</span></p>
              <button type="button" aria-label="Compartir" className="grid size-10 place-items-center rounded-full border border-line text-cream"><Share2 className="size-4" /></button>
            </div>

            {/* Datos clave */}
            <ul className="card mt-6 divide-y divide-line" data-reveal>
              <InfoRow Icon={CalendarDays} title={date} sub={`Puertas ${doors}`} />
              <InfoRow Icon={MapPin} title={venueKnown ? event.venue_name! : "Locación a confirmar"} sub={`${event.city}${venueKnown ? "" : " · se revela antes del evento"}`} href="#locacion" />
              <InfoRow Icon={ShieldCheck} title="Mayores de 18" sub="Ingreso con DNI y QR personal" />
            </ul>

            {/* CTA principal (móvil) */}
            <Link href={ticketsHref} className="btn btn-gold mt-5 w-full lg:hidden" data-reveal>
              <Ticket className="size-4" /> {from !== null ? `Entradas desde ${formatARS(from)}` : "Entradas"}
            </Link>

            {/* Lo que vas a vivir */}
            <section className="mt-12" data-reveal>
              <h2 className="display text-[26px]">Lo que vas a vivir</h2>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <img src="/fotos/multitud-confetti.jpg" alt="" loading="lazy" className="col-span-2 aspect-[16/10] w-full rounded-2xl object-cover" />
                <img src="/fotos/dj-rojo.jpg" alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
                <img src="/fotos/haces.jpg" alt="" loading="lazy" className="aspect-square w-full rounded-2xl object-cover" />
              </div>
              <p className="mt-2 text-[11px] text-dim">Imágenes de referencia.</p>
            </section>

            {/* Desplegables */}
            <section className="mt-10" aria-label="Información del evento">
              <Acc Icon={Info} title="Sobre el evento" open>
                <p>{event.description}</p>
              </Acc>
              <Acc Icon={Music2} title="Line up">
                <p>A confirmar. Se anuncia por este medio y por Instagram.</p>
              </Acc>
              <Acc id="locacion" Icon={MapPin} title="Locación">
                <p>{venueKnown ? `${event.venue_name}${event.venue_address ? ` · ${event.venue_address}` : ""}` : "La locación exacta se revela antes del evento. Te llega por mail junto con tu acceso."}</p>
                <div className="relative mt-4 grid h-40 place-items-center overflow-hidden rounded-xl border border-line bg-[radial-gradient(circle_at_50%_55%,rgba(216,176,106,0.16),transparent_60%),repeating-linear-gradient(0deg,transparent_0_23px,rgba(232,206,150,0.06)_23px_24px),repeating-linear-gradient(90deg,transparent_0_23px,rgba(232,206,150,0.06)_23px_24px)]">
                  <span className="grid justify-items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-cream/80">
                    <MapPin className="size-6 text-gold" /> {event.city}
                  </span>
                </div>
              </Acc>
              <Acc Icon={Clock} title="Horarios y acceso">
                <ul className="grid gap-1.5">
                  <li>Apertura de puertas: <b className="text-cream">{doors}</b></li>
                  <li>Ingreso con QR personal (uno por persona) y DNI.</li>
                  <li>Derecho de admisión y permanencia.</li>
                </ul>
              </Acc>
              <Acc Icon={CircleHelp} title="Preguntas frecuentes">
                <div className="grid gap-4">
                  {event.faq_json.map((f) => (
                    <div key={f.q}>
                      <p className="font-semibold text-cream">{f.q}</p>
                      <p className="mt-1">{f.a}</p>
                    </div>
                  ))}
                </div>
              </Acc>
            </section>
          </div>

          {/* Caja de entradas (desktop) */}
          <aside className="hidden lg:block">
            <div className="card sticky top-24 mt-24 p-6">
              <p className="label text-gold">Entradas</p>
              <p className="mt-2 text-[13px] text-mute">Desde</p>
              <p className="display-n text-[40px]">{from !== null ? formatARS(from) : "—"}</p>
              <ul className="mt-4 grid gap-2 text-[13px]">
                {tiers.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 border-t border-line pt-2">
                    <span className={t.state === "ACTIVE" ? "text-cream" : "text-dim"}>{t.name}</span>
                    <span className={t.state === "ACTIVE" ? "text-gold-hi" : "text-dim"}>{t.state === "ACTIVE" ? (t.price !== null ? formatARS(t.price) : "") : t.state === "SOLD_OUT" ? "Agotado" : "Próximamente"}</span>
                  </li>
                ))}
              </ul>
              <Link href={ticketsHref} className="btn btn-gold mt-6 w-full"><Ticket className="size-4" /> Elegir entradas</Link>
            </div>
          </aside>
        </div>
      </main>

      {/* Barra fija de compra (móvil) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <div className="wrap flex h-[76px] items-center justify-between gap-3">
          <div>
            <p className="text-[11px] text-mute">{from !== null ? "Desde" : event.subtitle}</p>
            <p className="display-n text-[22px]">{from !== null ? formatARS(from) : event.title}</p>
          </div>
          <Link href={ticketsHref} className="btn btn-gold px-7"><Ticket className="size-4" /> Entradas</Link>
        </div>
      </div>
      <Footer padBottom={false} />
      <Reveal />
    </>
  );
}

function InfoRow({ Icon, title, sub, href }: { Icon: typeof MapPin; title: string; sub: string; href?: string }) {
  const inner = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink-3 text-gold"><Icon className="size-[18px]" /></span>
      <span className="min-w-0">
        <span className="block text-[14.5px] font-semibold text-cream">{title}</span>
        <span className="block text-[12.5px] text-mute">{sub}</span>
      </span>
    </>
  );
  return <li>{href ? <a href={href} className="flex items-center gap-3 p-3.5">{inner}</a> : <div className="flex items-center gap-3 p-3.5">{inner}</div>}</li>;
}

function Acc({ id, Icon, title, open, children }: { id?: string; Icon: typeof MapPin; title: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details id={id} open={open} className="scroll-mt-24 border-b border-line">
      <summary className="flex items-center gap-3 py-4">
        <Icon className="size-[18px] text-gold" />
        <span className="flex-1 text-[15px] font-semibold">{title}</span>
        <ChevronDown className="chev size-5 text-mute transition-transform duration-300" />
      </summary>
      <div className="acc-body pb-5 pl-[30px] text-[14px] leading-relaxed text-mute">{children}</div>
    </details>
  );
}
