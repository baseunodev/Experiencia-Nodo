import { PageShell } from "@/components/tq/PageShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Términos y condiciones" };

export default function Terminos() {
  return (
    <PageShell kicker="Legal" title="Términos">
      <p className="rounded-xl border border-gold/30 bg-gold/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-gold-hi">
        Borrador pendiente de revisión legal. El texto definitivo se publica antes de habilitar la venta real.
      </p>
      <ul className="mt-8 grid gap-4 text-[14px] leading-relaxed text-mute">
        <li>El acceso es exclusivo para mayores de 18 años con DNI.</li>
        <li>Cada entrada tiene un QR único y personal que se valida una sola vez en puerta.</li>
        <li>La organización se reserva el derecho de admisión y permanencia.</li>
        <li>Política de devoluciones y transferencias: a definir antes de la venta real.</li>
      </ul>
    </PageShell>
  );
}
