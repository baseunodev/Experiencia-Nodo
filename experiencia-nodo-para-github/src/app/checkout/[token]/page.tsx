import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TimerOff } from "lucide-react";
import { getCheckout } from "@/lib/orders";
import { formatARS, formatEventDate, formatEventTime } from "@/lib/format";
import { FlowHeader, Steps } from "@/components/tq/Flow";
import { CheckoutForm } from "@/components/tq/CheckoutForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
type Props = { params: Promise<{ token: string }> };

export default async function CheckoutPage({ params }: Props) {
  const { token } = await params;
  const co = await getCheckout(decodeURIComponent(token));
  if (!co) notFound();
  if (co.status === "PAID") redirect(`/acceso/${co.token}`);
  const { event } = co;
  const date = event.date_to_confirm ? "Fecha a confirmar" : `${formatEventDate(event.event_date)} · ${formatEventTime(event.event_date)}`;
  const entradas = `/eventos/${event.slug}/entradas`;
  const count = co.items.reduce((a, i) => a + i.quantity, 0);
  const sim = process.env.NEXT_PUBLIC_SIMULATION_MODE !== "false";

  return (
    <>
      <FlowHeader back={entradas} backLabel="Volver a entradas" title={event.title} sub={`${date} · ${event.city}`} />
      <main className="wrap pb-16 pt-6 lg:pt-10">
        <Steps current={1} />
        {co.status !== "RESERVED" ? (
          <div className="card mx-auto mt-10 grid max-w-md justify-items-center gap-4 p-8 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-ink-3 text-gold"><TimerOff className="size-6" /></span>
            <h1 className="display-n text-[22px]">{co.status === "CANCELLED" ? "Reserva cancelada" : "Tu reserva venció"}</h1>
            <p className="text-[14px] text-mute">Liberamos las entradas. Si todavía hay lugar, podés volver a elegirlas.</p>
            <Link href={entradas} className="btn btn-gold w-full">Elegir entradas</Link>
          </div>
        ) : (
          <>
            <h1 className="display mt-6 text-[clamp(32px,8.5vw,60px)]">Tus <span className="gold-text">datos</span></h1>
            <CheckoutForm
              token={co.token}
              expiresAt={co.expiresAt!}
              total={co.total}
              totalLabel={formatARS(co.total)}
              entradasHref={entradas}
              sim={sim}
              lines={co.items.map((i) => ({ name: i.name, is_vip: i.is_vip, quantity: i.quantity, subtotal: formatARS(i.unit_price * i.quantity) }))}
              slots={co.items.flatMap((i) => Array.from({ length: i.quantity }, () => ({ label: i.name, is_vip: i.is_vip })))}
              summary={{ title: event.title, sub: event.subtitle ?? "", date, count }}
            />
          </>
        )}
      </main>
    </>
  );
}
