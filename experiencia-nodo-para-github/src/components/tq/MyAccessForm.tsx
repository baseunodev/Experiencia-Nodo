"use client";
import { useState } from "react";
import Link from "next/link";
import { Mail, UserRound, Ticket, ArrowUpRight, Search } from "lucide-react";

type Row = { token: string; title: string; sub: string | null; date: string; count: number };

/** Recupera los accesos con email + nombre. En modo demo busca en este dispositivo. */
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

export function MyAccessForm() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim().toLowerCase();
    const name = String(f.get("name") ?? "").trim();
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/mis-accesos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, name }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "No pudimos buscar.");
      let out: Row[] = (d.orders ?? []).map((o: { token: string; title: string; subtitle: string | null; event_date: string; count: number }) => ({
        token: o.token, title: o.title, sub: o.subtitle, count: o.count,
        date: new Intl.DateTimeFormat("es-AR", { weekday: "short", day: "2-digit", month: "short", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(o.event_date)).replace(/[.,]/g, "").toUpperCase(),
      }));
      if (d.demo) {
        try {
          const n = norm(name);
          const local = JSON.parse(localStorage.getItem("nodo-accesos") ?? "[]") as (Row & { email: string; names?: string[] })[];
          out = local.filter((x) => x.email === email && (x.names ?? []).includes(n));
        } catch {}
      }
      setRows(out);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); }
    finally { setBusy(false); }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={submit} className="card grid h-fit gap-4 p-5 sm:p-6">
        <p className="text-[14px] text-mute">Ingresá el email de la compra y tu nombre tal como figura en el acceso.</p>
        <label className="grid gap-1.5 text-[12.5px] font-semibold text-cream/85">Email
          <span className="relative"><Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-dim" /><input name="email" required type="email" autoComplete="email" placeholder="tu@email.com" className="input w-full pl-10" /></span>
        </label>
        <label className="grid gap-1.5 text-[12.5px] font-semibold text-cream/85">Nombre y apellido
          <span className="relative"><UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-dim" /><input name="name" required minLength={3} autoComplete="name" placeholder="Como lo pusiste al comprar" className="input w-full pl-10" /></span>
        </label>
        <button disabled={busy} className="btn btn-gold w-full"><Search className="size-4" /> {busy ? "Buscando…" : "Ver mis accesos"}</button>
        {err && <p className="text-[12.5px] text-err" role="alert">{err}</p>}
      </form>

      <div aria-live="polite">
        {rows && rows.length > 0 ? (
          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.token}>
                <Link href={`/acceso/${r.token}`} className="card flex items-center gap-4 p-4 transition-colors hover:border-gold/40">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink-3 text-gold"><Ticket className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{r.title}</span>
                    <span className="block truncate text-[12.5px] text-mute">{r.date} · {r.count} {r.count === 1 ? "acceso" : "accesos"}</span>
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold text-ink"><ArrowUpRight className="size-4" /></span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid h-full min-h-[220px] place-items-center rounded-[20px] border border-dashed border-line p-8 text-center">
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink-3 text-gold"><Ticket className="size-6" /></span>
              <p className="mt-4 font-semibold">{rows ? "No encontramos accesos" : "Tus accesos aparecen acá"}</p>
              <p className="mt-1 text-[13px] text-mute">{rows ? "Revisá el email y el nombre. Tienen que ser los de la compra." : "Cada QR es personal y se valida una vez en puerta."}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
