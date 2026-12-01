import { Mail, IdCard, Ticket } from "lucide-react";
import { PageShell } from "@/components/tq/PageShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis accesos" };

// La búsqueda real (Email + DNI → pases) llega en la Fase 2.
export default function MisAccesos() {
  return (
    <PageShell kicker="Tu cuenta" title={<>Mis <span className="gold-text">accesos</span></>}>
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <form className="card grid gap-4 p-5 sm:p-6" aria-describedby="ma-note">
          <p className="text-[14px] text-mute">Ingresá con el email y DNI que usaste al comprar.</p>
          <label className="grid gap-1.5 text-[12.5px] font-semibold text-cream/85">Email
            <span className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-dim" /><input disabled type="email" placeholder="tu@email.com" className="input w-full pl-10" /></span>
          </label>
          <label className="grid gap-1.5 text-[12.5px] font-semibold text-cream/85">DNI
            <span className="relative"><IdCard className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-dim" /><input disabled inputMode="numeric" placeholder="Sin puntos" className="input w-full pl-10" /></span>
          </label>
          <button type="button" disabled className="btn btn-gold w-full">Ver mis accesos</button>
          <p id="ma-note" className="text-[12px] text-gold-hi">Vista previa: se habilita junto con la compra (Fase 2).</p>
        </form>
        <div className="grid place-items-center rounded-[20px] border border-dashed border-line p-8 text-center">
          <div>
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink-3 text-gold"><Ticket className="size-6" /></span>
            <p className="mt-4 font-semibold">Todavía no tenés accesos</p>
            <p className="mt-1 text-[13px] text-mute">Cuando compres, tu QR aparece acá.</p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
