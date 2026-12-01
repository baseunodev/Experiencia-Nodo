import { ChevronDown, Instagram, QrCode, ScanLine, ShieldCheck, Smartphone } from "lucide-react";
import { getFeaturedEvent } from "@/lib/data";
import { PageShell } from "@/components/tq/PageShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ayuda" };

const BASE = [
  { q: "¿Cómo recibo mi entrada?", a: "Al terminar la compra ves tus QR (podés guardarlos como imagen). Después los recuperás en Mis accesos con el email de la compra y tu nombre." },
  { q: "¿Puedo transferir mi entrada?", a: "Cada QR es personal y lleva el nombre de quien entra. Las transferencias se definirán antes de abrir la venta real." },
  { q: "¿Hay devoluciones?", a: "La política de devoluciones se publica en Términos antes de habilitar la venta real." },
];

export default async function Ayuda() {
  const ev = await getFeaturedEvent();
  const faqs = [...(ev?.faq_json ?? []), ...BASE];
  return (
    <PageShell kicker="Centro de ayuda" title="Ayuda">
      <section aria-label="Preguntas frecuentes" className="border-t border-line">
        {faqs.map((f, n) => (
          <details key={f.q} open={n === 0} className="border-b border-line">
            <summary className="flex items-center gap-3 py-4">
              <span className="flex-1 text-[15px] font-semibold">{f.q}</span>
              <ChevronDown className="chev size-5 text-mute transition-transform duration-300" />
            </summary>
            <p className="acc-body pb-5 text-[14px] leading-relaxed text-mute">{f.a}</p>
          </details>
        ))}
      </section>

      <section id="qr" className="mt-14 scroll-mt-24" data-reveal>
        <h2 className="display text-[28px]">Cómo funciona <span className="gold-text">tu QR</span></h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { Icon: Smartphone, t: "Lo recibís", d: "Al terminar la compra ves tu QR y queda guardado en Mis accesos." },
            { Icon: ShieldCheck, t: "Es personal", d: "Un QR por persona, con su nombre." },
            { Icon: ScanLine, t: "Se escanea una vez", d: "En puerta lo validamos y queda usado." },
          ].map(({ Icon, t, d }, n) => (
            <li key={t} className="card p-5">
              <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-xl bg-ink-3 text-gold"><Icon className="size-5" /></span><span className="display-n text-[28px] text-dim">0{n + 1}</span></div>
              <p className="mt-4 font-semibold">{t}</p>
              <p className="mt-1 text-[13px] text-mute">{d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-2 text-[12.5px] text-mute"><QrCode className="size-4 text-gold" /> Tip: subí el brillo del celu al llegar a la puerta.</p>
      </section>

      <section id="contacto" className="mt-14 scroll-mt-24" data-reveal>
        <h2 className="display text-[28px]">Contacto</h2>
        <div className="card mt-5 flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="text-[14px] text-mute">Escribinos por mensaje directo en Instagram.</p>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" className="btn btn-ghost h-11 px-5"><Instagram className="size-4" /> Instagram</a>
        </div>
      </section>
    </PageShell>
  );
}
