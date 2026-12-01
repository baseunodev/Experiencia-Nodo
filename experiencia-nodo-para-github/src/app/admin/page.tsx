import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { requirePage } from "@/lib/auth";
import { getAdminEvent, getAdminTiers, getSummary, pickEvent, recentAudit } from "@/lib/admin";
import { formatARS } from "@/lib/format";
import { AdminShell, Empty, Panel } from "@/components/staff/AdminShell";
import { CostsForm } from "@/components/staff/CostsForm";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const time = (iso: string) => new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso));

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const s = await requirePage("admin");
  const { e } = await searchParams;
  const { events, current } = await pickEvent(e);
  const ev = current ? await getAdminEvent(current.id) : null;
  if (!ev) return <AdminShell s={s} tab="resumen" events={events} current={current}><Empty /></AdminShell>;

  const tiers = await getAdminTiers(ev.id);
  const sum = await getSummary(ev.id, tiers, ev);
  const audit = await recentAudit();
  const cost = sum.totalCost;
  const covered = cost > 0 ? Math.min(sum.revenue / cost, 1) : 0;
  const missing = Math.max(cost - sum.revenue, 0);
  const needed = sum.generalPrice && missing > 0 ? Math.ceil(missing / sum.generalPrice) : 0;
  const margin = sum.revenue - cost;

  return (
    <AdminShell s={s} tab="resumen" events={events} current={current}>
      <h1 className="sr-only">Resumen</h1>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi label="Vendidas" value={`${sum.sold}`} sub={`de ${sum.capacity} · ${pct(sum.issued, sum.capacity)}% ocupado`} bar={sum.issued / sum.capacity} />
        <Kpi label="Cortesías" value={`${sum.courtesies}`} sub="Descuentan aforo, no lotes" />
        <Kpi label="Recaudación bruta" value={formatARS(sum.revenue)} sub="Sin comisiones" gold />
        <Kpi label="Ticket promedio" value={formatARS(sum.avgTicket)} sub="Solo entradas pagas" />
        <Kpi label="Ingresados" value={`${sum.inside}`} sub={`de ${sum.issued} emitidos`} bar={sum.issued ? sum.inside / sum.issued : 0} className="col-span-2 lg:col-span-1" />
      </ul>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel title="Punto de equilibrio" sub={`Costo total proyectado: ${formatARS(cost)}`}
          right={ev.costs_are_reference ? <span className="chip chip-gold"><AlertTriangle className="size-3.5" /> Referencial</span> : null}>
          <div className="flex items-end justify-between gap-3">
            <p className="display-n text-[40px] tabular-nums">{Math.round(covered * 100)}%</p>
            <p className="pb-1.5 text-right text-[12.5px] text-mute">{formatARS(sum.revenue)} de {formatARS(cost)}</p>
          </div>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/8" role="progressbar" aria-valuenow={Math.round(covered * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Avance hacia el punto de equilibrio">
            <div className="h-full rounded-full bg-[linear-gradient(90deg,#8e6b33,#d8b06a,#f2d9a2)]" style={{ width: `${covered * 100}%` }} />
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
            <Stat k="Falta recaudar" v={formatARS(missing)} />
            <Stat k="Entradas para cubrir" v={missing <= 0 ? "Cubierto" : sum.generalPrice ? `${needed} a ${formatARS(sum.generalPrice)}` : "Sin lote general"} />
            <Stat k={margin >= 0 ? "Margen neto estimado" : "Resultado hoy"} v={margin < 0 ? `−${formatARS(-margin)}` : formatARS(margin)} tone={margin >= 0 ? "gold" : "err"} />
          </dl>
          <div className="mt-6 border-t border-line pt-5"><CostsForm ev={ev} /></div>
        </Panel>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4">
          <Panel title="Desglose por lote">
            <div className="-mx-1 overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-[13px]">
                <thead className="text-[11px] uppercase tracking-[0.1em] text-dim">
                  <tr><th className="px-1 pb-2 font-semibold">Lote</th><th className="px-1 pb-2 text-right font-semibold">Vend.</th><th className="px-1 pb-2 text-right font-semibold">Reserv.</th><th className="px-1 pb-2 text-right font-semibold">Disp.</th><th className="px-1 pb-2 text-right font-semibold">Recaudado</th></tr>
                </thead>
                <tbody className="tabular-nums">
                  {tiers.map((t) => (
                    <tr key={t.id} className="border-t border-line">
                      <td className="px-1 py-2.5"><span className={t.is_vip ? "text-gold-hi" : ""}>{t.name}</span><span className="block text-[11.5px] text-dim">{formatARS(t.price)} · {t.is_active ? "activo" : "inactivo"}</span></td>
                      <td className="px-1 text-right">{t.sold_count}<span className="text-dim">/{t.total_stock}</span></td>
                      <td className="px-1 text-right">{t.held}</td>
                      <td className="px-1 text-right">{t.available}</td>
                      <td className="px-1 text-right">{formatARS(t.revenue)}</td>
                    </tr>
                  ))}
                  {!tiers.length && <tr><td colSpan={5} className="py-4 text-mute">Todavía no hay lotes.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Últimos cambios" sub="Quién hizo qué en el panel">
            {audit.length ? (
              <ul className="grid gap-2.5 text-[13px]">
                {audit.map((a, i) => <li key={i} className="flex justify-between gap-3"><span className="min-w-0"><b className="font-semibold">{a.staff_name}</b> <span className="text-mute">{a.action}</span></span><span className="shrink-0 text-[12px] text-dim">{time(a.at)}</span></li>)}
              </ul>
            ) : <p className="text-[13px] text-mute">Sin movimientos todavía.</p>}
          </Panel>
        </div>
      </div>
    </AdminShell>
  );
}

function Kpi({ label, value, sub, bar, gold, className = "" }: { label: string; value: string; sub: string; bar?: number; gold?: boolean; className?: string }) {
  return (
    <li className={`card p-4 ${className}`}>
      <p className="label text-mute">{label}</p>
      <p className={`display-n mt-2 text-[26px] tabular-nums ${gold ? "text-gold-hi" : ""}`}>{value}</p>
      <p className="mt-1 text-[11.5px] text-dim">{sub}</p>
      {bar !== undefined && <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8"><div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(bar, 1) * 100}%` }} /></div>}
    </li>
  );
}

function Stat({ k, v, tone }: { k: string; v: string; tone?: "gold" | "err" }) {
  return (
    <div className="rounded-xl border border-white/8 bg-ink-3/60 p-3">
      <dt className="text-[11.5px] text-mute">{k}</dt>
      <dd className={`mt-1 font-semibold tabular-nums ${tone === "gold" ? "text-gold-hi" : tone === "err" ? "text-err" : "text-cream"}`}>{v}</dd>
    </div>
  );
}
