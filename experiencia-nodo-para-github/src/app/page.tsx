import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Ticket } from "lucide-react";
import { loadFeatured } from "@/lib/site";
import { dateParts, formatEventTime } from "@/lib/format";
import { PyramidMark } from "@/components/brand/BrandMarks";
import { TopBar } from "@/components/tq/TopBar";
import { BottomNav } from "@/components/tq/BottomNav";
import { Footer } from "@/components/tq/Footer";
import { HeroSlides, type Slide } from "@/components/tq/HeroSlides";
import { NotifyForm } from "@/components/tq/NotifyForm";
import { Reveal } from "@/components/tq/Reveal";

export const dynamic = "force-dynamic";

const SLIDES: Slide[] = [
  { m: "/fotos/hero-piramide-m.jpg", d: "/fotos/hero-piramide.jpg", cap: "Render conceptual · escenografía" },
  { m: "/fotos/multitud-naranja.jpg", d: "/fotos/multitud-confetti.jpg", cap: "Imagen de referencia" },
  { m: "/fotos/escenario.jpg", d: "/fotos/manos.jpg", cap: "Imagen de referencia" },
  { m: "/fotos/silueta.jpg", d: "/fotos/dj-rojo.jpg", cap: "Imagen de referencia" },
];

export default async function Home() {
  const { event, featured } = await loadFeatured();
  const evHref = event ? `/eventos/${event.slug}` : "/eventos";
  const ticketsHref = event ? `/eventos/${event.slug}/entradas` : "/eventos";
  const dp = event && !event.date_to_confirm ? dateParts(event.event_date) : null;
  const selling = event?.campaign_mode === "VENTA_ACTIVA";

  const stories = [
    { label: "Entradas", href: ticketsHref, mark: true },
    { label: "Central", href: evHref, img: "/fotos/hero-piramide-m.jpg" },
    { label: "House", href: "#ecosistema", img: "/fotos/silueta.jpg" },
    { label: "Umbral", href: "#ecosistema", img: "/fotos/humo.jpg" },
    { label: "Galería", href: "/galeria", img: "/fotos/manos.jpg" },
    { label: "Locación", href: `${evHref}#locacion`, img: "/fotos/circulo.jpg" },
    { label: "Ayuda", href: "/ayuda", img: "/fotos/haces.jpg" },
  ];

  return (
    <>
      <TopBar featured={featured} overlay />
      <main>
        {/* 1 · Fotos a pantalla completa + evento en venta */}
        <HeroSlides slides={SLIDES}>
          {event && (
            <div className="wrap pb-7 lg:pb-12">
              <div className="rise flex flex-wrap items-center gap-2" style={{ ["--d" as string]: ".1s" }}>
                {selling && <span className="chip chip-gold"><span className="live-dot" /> En venta</span>}
                {event.subtitle && <span className="chip">{event.subtitle.split("·")[0].trim()}</span>}
              </div>
              <h1 className="display rise mt-4 text-[clamp(52px,15vw,148px)]" style={{ ["--d" as string]: ".2s" }}>
                Nodo<br /><span className="gold-text">Central</span>
              </h1>
              <p className="rise mt-4 text-[13px] font-semibold uppercase tracking-[0.14em] text-cream/85" style={{ ["--d" as string]: ".3s" }}>
                {dp ? `${dp.wd} ${dp.day} ${dp.mon} · ${formatEventTime(event.event_date)}` : "Fecha a confirmar"} <span className="text-gold">·</span> {event.city}
              </p>
              <div className="rise mt-6 flex flex-wrap items-center gap-2.5" style={{ ["--d" as string]: ".4s" }}>
                <Link href={ticketsHref} className="btn btn-gold flex-[1.6] px-4 sm:flex-none sm:px-8"><Ticket className="size-4" /> Comprar entradas</Link>
                <Link href={evHref} className="btn btn-ghost flex-1 px-4 sm:flex-none sm:px-6">Ver evento</Link>
              </div>
              {featured?.priceLabel && <p className="rise mt-3 text-[12px] text-mute" style={{ ["--d" as string]: ".5s" }}>Entradas desde <span className="font-semibold text-cream">{featured.priceLabel}</span></p>}
            </div>
          )}
        </HeroSlides>

        {/* 2 · Accesos rápidos (historias) */}
        <nav aria-label="Explorar" className="wrap -mt-1 pb-2 pt-5">
          <ul className="rail gap-4">
            {stories.map((s) => (
              <li key={s.label}>
                <Link href={s.href} className="flex w-[70px] flex-col items-center gap-2">
                  <span className="story-ring grid size-[68px] place-items-center rounded-full p-[2px]">
                    <span className="grid size-full place-items-center overflow-hidden rounded-full border-[3px] border-ink bg-ink-3">
                      {s.mark ? <PyramidMark className="h-6 w-7" /> : <img src={s.img} alt="" className="size-full object-cover" />}
                    </span>
                  </span>
                  <span className="text-[11.5px] font-medium text-cream/85">{s.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* 3 · Ecosistema NODO */}
        <section id="ecosistema" className="scroll-mt-20 pt-12 lg:pt-20">
          <div className="wrap" data-reveal>
            <h2 className="display text-[clamp(34px,8vw,72px)]">Ecosistema <span className="gold-text">Nodo</span></h2>
            <p className="mt-2 text-[13px] text-mute">Tres formatos. Elegí el tuyo.</p>
          </div>
          <div className="mt-6 lg:mt-10">
            <ul className="rail wrap pb-2 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible">
              <EcoCard
                img="/fotos/hero-piramide-m.jpg" name="Nodo Central" desc="Formato insignia. Alta producción."
                status={selling ? <span className="chip chip-gold"><span className="live-dot" /> En venta</span> : <span className="chip">Próximamente</span>}
                cta={<Link href={ticketsHref} className="btn btn-gold h-10 px-5 text-[12px]">Entradas <ArrowRight className="size-4" /></Link>}
                href={evHref}
              />
              <EcoCard
                img="/fotos/silueta.jpg" name="Nodo House" desc="Formato club. Más chico, más cerca."
                status={<span className="chip">Próximamente</span>}
                cta={<NotifyForm targetFormat="NODO_HOUSE" />}
              />
              <EcoCard
                img="/fotos/humo.jpg" name="Nodo Umbral" desc="Línea experimental."
                status={<span className="chip">En desarrollo</span>}
              />
            </ul>
          </div>
        </section>

        {/* 4 · Próximos eventos (formato tiquetera) */}
        <section className="wrap pt-14 lg:pt-20">
          <div className="flex items-end justify-between" data-reveal>
            <h2 className="display text-[clamp(24px,6vw,44px)]">Próximos eventos</h2>
            <Link href="/eventos" className="flex shrink-0 items-center gap-1 pb-1 text-[12.5px] font-semibold text-gold">Ver todos <ArrowRight className="size-3.5" /></Link>
          </div>
          <ul className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3">
            {event && (
              <li data-reveal>
                <Link href={evHref} className="card flex items-center gap-3.5 p-2.5 pr-4 transition-colors hover:border-gold/40">
                  <span className="relative h-[92px] w-[72px] shrink-0 overflow-hidden rounded-xl">
                    <img src="/fotos/hero-piramide-m.jpg" alt="" className="size-full object-cover" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">{dp ? `${dp.wd} ${dp.day} ${dp.mon} · ${formatEventTime(event.event_date)}` : "Fecha a confirmar"}</p>
                    <p className="display-n mt-1 truncate text-[18px]">{event.title}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-mute"><MapPin className="size-3.5 shrink-0 text-gold" /> <span className="truncate">{event.hide_venue_publicly || !event.venue_name ? "Locación a confirmar" : event.venue_name} · {event.city}</span></p>
                    {featured?.priceLabel && <p className="mt-1.5 text-[12.5px] text-cream">Desde <b>{featured.priceLabel}</b></p>}
                  </div>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold text-ink"><ArrowUpRight className="size-4" /></span>
                </Link>
              </li>
            )}
            <li data-reveal className="card flex items-center gap-3.5 p-2.5 pr-4">
              <span className="h-[92px] w-[72px] shrink-0 overflow-hidden rounded-xl"><img src="/fotos/silueta.jpg" alt="" className="size-full object-cover opacity-80" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mute">Fecha a anunciar</p>
                <p className="display-n mt-1 text-[18px]">Nodo House</p>
                <div className="mt-2"><NotifyForm targetFormat="NODO_HOUSE" /></div>
              </div>
            </li>
          </ul>
        </section>

        {/* 5 · Galería */}
        <section className="pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="wrap flex items-end justify-between" data-reveal>
            <h2 className="display text-[clamp(24px,6vw,44px)]">Galería</h2>
            <Link href="/galeria" className="flex items-center gap-1 pb-1 text-[12.5px] font-semibold text-gold">Ver todo <ArrowRight className="size-3.5" /></Link>
          </div>
          <ul className="rail wrap mt-5">
            {["multitud-confetti", "dj-rojo", "escenario", "manos", "circulo", "haces"].map((f, n) => (
              <li key={f} className={`${n === 0 ? "w-[78%] sm:w-[46%] lg:w-[38%]" : "w-[58%] sm:w-[30%] lg:w-[24%]"}`}>
                <Link href="/galeria" className="block overflow-hidden rounded-2xl">
                  <img src={`/fotos/${f}.jpg`} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover transition-transform duration-700 hover:scale-[1.04]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
      <BottomNav />
      <Reveal />
    </>
  );
}

function EcoCard({ img, name, desc, status, cta, href }: { img: string; name: string; desc: string; status: React.ReactNode; cta?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <img src={img} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,6,5,0.35)_0%,transparent_30%,rgba(7,6,5,0.55)_62%,rgba(7,6,5,0.96)_100%)]" />
      <div className="absolute left-4 top-4">{status}</div>
      <PyramidMark className="absolute right-4 top-4 h-5 w-6 opacity-90" />
    </>
  );
  return (
    <li className="group relative aspect-[3/4.1] w-[84%] overflow-hidden rounded-[22px] border border-line sm:w-[48%] lg:w-auto" data-reveal>
      {href ? <Link href={href} aria-label={name} className="absolute inset-0">{body}</Link> : body}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5">
        <h3 className="display text-[34px] leading-[0.95]">{name.split(" ")[0]}<br /><span className="gold-text">{name.split(" ").slice(1).join(" ")}</span></h3>
        <p className="mt-2 text-[13px] text-cream/75">{desc}</p>
        {cta && <div className="pointer-events-auto mt-4">{cta}</div>}
      </div>
    </li>
  );
}
