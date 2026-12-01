import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { requirePage } from "@/lib/auth";
import { getAdminEvent, getAdminTiers, getSummary, pickEvent } from "@/lib/admin";
import { AdminShell, Empty, Panel } from "@/components/staff/AdminShell";
import { NewTier, TierCard } from "@/components/staff/TierEditor";
import { CourtesyForm } from "@/components/staff/CourtesyForm";

export const metadata: Metadata = { title: "Lotes · Panel", robots: { index: false, follow: false } };

export default async function AdminLotes({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const s = await requirePage("admin");
  const { e } = await searchParams;
  const { events, current } = await pickEvent(e);
  const ev = current ? await getAdminEvent(current.id) : null;
  if (!ev) return <AdminShell s={s} tab="lotes" events={events} current={current}><Empty /></AdminShell>;
  const tiers = await getAdminTiers(ev.id);
  const sum = await getSummary(ev.id, tiers, ev);
  const stock = tiers.reduce((a, t) => a + t.total_stock, 0);
  const over = stock + sum.courtesies - ev.total_capacity;
  const free = Math.max(ev.total_capacity - sum.committed, 0);

  return (
    <AdminShell s={s} tab="lotes" events={events} current={current}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
        <Panel title="Lotes y stock" sub={`Stock en lotes: ${stock} · Cortesías: ${sum.courtesies} · Aforo: ${ev.total_capacity}`}>
          {over > 0 && (
            <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-[#ffb000]/40 bg-[#ffb000]/[0.08] px-3.5 py-3 text-[13px] text-cream">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#ffb000]" />
              <span>El stock de los lotes más las cortesías supera el aforo por <b>{over}</b>. La venta frena igual al llegar al aforo, pero conviene ajustar.</span>
            </p>
          )}
          <ol className="grid gap-3">
            {tiers.map((t, i) => <TierCard key={`${t.id}-${t.sort_order}-${t.total_stock}-${t.price}-${t.is_active}`} t={t} eventId={ev.id} first={i === 0} last={i === tiers.length - 1} />)}
          </ol>
          <div className="mt-3"><NewTier eventId={ev.id} /></div>
        </Panel>
        <Panel title="Emitir cortesía / invitado" sub="Accesos reales a $0 con QR. Cuentan para el aforo, no para la recaudación.">
          <CourtesyForm eventId={ev.id} free={free} />
        </Panel>
      </div>
    </AdminShell>
  );
}
