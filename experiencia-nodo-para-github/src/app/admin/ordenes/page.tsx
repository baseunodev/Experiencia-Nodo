import type { Metadata } from "next";
import Link from "next/link";
import { Download, ExternalLink, Search } from "lucide-react";
import { requirePage } from "@/lib/auth";
import { demoPassLink, listWaitlist, pickEvent, searchAttendees } from "@/lib/admin";
import { AdminShell, Empty, Panel } from "@/components/staff/AdminShell";
import { RevokeButton } from "@/components/staff/RevokeButton";

export const metadata: Metadata = { title: "Órdenes · Panel", robots: { index: false, follow: false }, referrer: "no-referrer" };

const art = (iso: string) => new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(iso));
const STATUS = { VALID: ["Válido", "text-cream"], USED: ["Ingresó", "text-gold-hi"], REVOKED: ["Anulado", "text-err"] } as const;

export default async function AdminOrdenes({ searchParams }: { searchParams: Promise<{ e?: string; q?: string; tab?: string }> }) {
  const s = await requirePage("admin");
  const { e, q = "", tab } = await searchParams;
  const { events, current } = await pickEvent(e);
  if (!current) return <AdminShell s={s} tab="ordenes" events={events} current={current}><Empty /></AdminShell>;
  const espera = tab === "espera";
  const base = `/admin/ordenes?e=${current.id}`;

  return (
    <AdminShell s={s} tab="ordenes" events={events} current={current}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full border border-line p-1 text-[12.5px] font-semibold">
          <Link href={base} className={`rounded-full px-4 py-2 ${!espera ? "bg-gold text-ink" : "text-mute hover:text-cream"}`}>Entradas</Link>
          <Link href={`${base}&tab=espera`} className={`rounded-full px-4 py-2 ${espera ? "bg-gold text-ink" : "text-mute hover:text-cream"}`}>Lista de espera</Link>
        </div>
        <a href={espera ? "/api/admin/export?type=espera" : `/api/admin/export?type=asistentes&e=${current.id}`} className="btn btn-ghost h-10 px-4 text-[12px]">
          <Download className="size-4" /> Exportar {espera ? "lista de espera" : "asistentes"} (CSV)
        </a>
      </div>
      {espera ? <Waitlist /> : <Attendees eventId={current.id} q={q} />}
    </AdminShell>
  );
}

async function Attendees({ eventId, q }: { eventId: string; q: string }) {
  const rows = await searchAttendees(eventId, q);
  const demoLinks = new Map<number, string | null>();
  for (const r of rows) if (r.order_ref !== null && !demoLinks.has(r.order_ref)) demoLinks.set(r.order_ref, await demoPassLink(r.order_ref));
  return (
    <Panel title="Entradas emitidas" sub={q ? `${rows.length} resultado(s) para “${q}”` : "Últimas 100. Buscá por nombre, email o código ND-XXXX."}>
      <form className="relative mb-4" role="search">
        <input type="hidden" name="e" value={eventId} />
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-dim" />
        <input name="q" defaultValue={q} placeholder="Nombre, email o ND-XXXX" aria-label="Buscar" className="input pl-11" />
      </form>
      <ul className="grid gap-2">
        {rows.map((r) => {
          const link = r.order_token ? `/acceso/${r.order_token}` : r.order_ref !== null ? demoLinks.get(r.order_ref) : null;
          const [st, tone] = STATUS[r.status];
          return (
            <li key={r.id} className="grid gap-2 rounded-xl border border-white/8 bg-ink-3/50 p-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2 text-[14px] font-semibold">
                  <span className="truncate">{r.attendee_name}</span>
                  <span className="font-mono text-[12px] text-gold">{r.short_code}</span>
                  <span className={`text-[12px] font-semibold ${tone}`}>{st}{r.status === "USED" && r.checked_in_at ? ` ${art(r.checked_in_at)}` : ""}</span>
                </p>
                <p className="mt-0.5 truncate text-[12px] text-mute">{r.is_courtesy ? `Cortesía · ${r.category_label} · emitida desde el panel` : `${r.category_label} · compró ${r.buyer_name} (${r.buyer_email})`}{r.is_courtesy && !r.buyer_email.endsWith("@cortesia.nodo") ? ` · ${r.buyer_email}` : ""} · {art(r.created_at)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {link && <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-[12px] hover:border-gold/60"><ExternalLink className="size-3.5" /> Ver pase</a>}
                {r.status !== "REVOKED" && <RevokeButton id={r.id} code={r.short_code} courtesy={r.is_courtesy} />}
              </div>
            </li>
          );
        })}
        {!rows.length && <li className="py-6 text-center text-[13px] text-mute">Sin resultados.</li>}
      </ul>
    </Panel>
  );
}

async function Waitlist() {
  const rows = await listWaitlist();
  return (
    <Panel title="Lista de espera" sub={`${rows.length} inscripto(s) · avisos de Nodo House y etapa Misterio`}>
      <ul className="grid gap-2">
        {rows.map((r, i) => (
          <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/8 bg-ink-3/50 p-3 text-[13px]">
            <span className="min-w-0"><b className="font-semibold">{r.full_name}</b> <span className="text-mute">{r.email}{r.phone ? ` · ${r.phone}` : ""}</span></span>
            <span className="text-[12px] text-dim">{r.target_format.replace("_", " ")} · {art(r.created_at)}</span>
          </li>
        ))}
        {!rows.length && <li className="py-6 text-center text-[13px] text-mute">Todavía no hay inscriptos.</li>}
      </ul>
    </Panel>
  );
}
