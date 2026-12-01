"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, CreditCard, FlaskConical, Lock, UserRound } from "lucide-react";

type Line = { name: string; is_vip: boolean; quantity: number; subtotal: string };
type Slot = { label: string; is_vip: boolean };

/** Paso 2 (datos) + 3 (pago simulado) con cuenta regresiva del hold de 10 min. */
export function CheckoutForm(p: {
  token: string; expiresAt: string; total: number; totalLabel: string; entradasHref: string; sim: boolean;
  lines: Line[]; slots: Slot[]; summary: { title: string; sub: string; date: string; count: number };
}) {
  const router = useRouter();
  const left = useCountdown(p.expiresAt);
  const expired = left <= 0;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const attendees = p.slots.slice(1).map((_, i) => ({ name: String(f.get(`a${i}_name`) ?? ""), dni: String(f.get(`a${i}_dni`) ?? "") }));
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/checkout/confirm", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: p.token, name: f.get("name"), email: f.get("email"), dni: f.get("dni"), phone: f.get("phone") || null, attendees, terms: f.get("terms") === "on" }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.access) throw new Error(d.error ?? "No pudimos confirmar.");
      try { // modo demo: recordar el pase en este dispositivo para "Mis accesos"
        const k = "nodo-accesos"; const list = JSON.parse(localStorage.getItem(k) ?? "[]");
        list.unshift({ token: d.access, email: String(f.get("email")).toLowerCase(), dni: String(f.get("dni")).replace(/\D/g, ""), title: p.summary.title, sub: p.summary.sub, date: p.summary.date, count: p.summary.count });
        localStorage.setItem(k, JSON.stringify(list.slice(0, 20)));
      } catch {}
      router.replace(`/acceso/${d.access}?nuevo=1`);
    } catch (e) { setErr(e instanceof Error ? e.message : "Error"); setBusy(false); }
  }

  async function cancel() {
    await fetch("/api/checkout/release", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: p.token }) }).catch(() => {});
    router.push(p.entradasHref);
  }

  const mm = String(Math.floor(Math.max(0, left) / 60)).padStart(2, "0");
  const ss = String(Math.max(0, left) % 60).padStart(2, "0");

  return (
    <form onSubmit={submit} className="mt-6 lg:grid lg:grid-cols-[1fr_380px] lg:gap-10">
      <div className="grid gap-6">
        {/* Reloj del hold */}
        <p className={`flex items-center gap-2 rounded-xl border px-3.5 py-3 text-[13px] ${expired ? "border-err/40 text-err" : left < 120 ? "border-gold/50 bg-gold/[0.08] text-gold-hi" : "border-line text-cream/85"}`} role="timer" aria-live="off">
          <Clock className="size-4 shrink-0" />
          {expired ? <>Tu reserva venció. <Link href={p.entradasHref} className="font-semibold underline">Volver a elegir</Link></> : <>Te guardamos las entradas por <b className="tabular-nums" suppressHydrationWarning>{mm}:{ss}</b></>}
        </p>

        {/* Comprador */}
        <fieldset disabled={expired || busy} className="card grid gap-4 p-4 sm:p-5">
          <legend className="sr-only">Tus datos</legend>
          <p className="flex items-center gap-2 text-[13px] font-semibold"><UserRound className="size-4 text-gold" /> Acceso 1 · {p.slots[0]?.label} <span className="text-mute">(vos)</span></p>
          <Field label="Nombre y apellido" name="name" autoComplete="name" required minLength={3} />
          <Field label="Email" name="email" type="email" autoComplete="email" required hint="Con este email recuperás tus accesos." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="DNI" name="dni" inputMode="numeric" required pattern="[0-9.\s]{6,12}" hint="Lo vas a mostrar en puerta." />
            <Field label="Teléfono (opcional)" name="phone" type="tel" autoComplete="tel" />
          </div>
        </fieldset>

        {/* Otros accesos */}
        {p.slots.length > 1 && (
          <fieldset disabled={expired || busy} className="card grid gap-4 p-4 sm:p-5">
            <legend className="sr-only">Datos de los otros accesos</legend>
            <p className="text-[13px] text-mute">Cada QR es personal. Completá quién usa cada acceso; si lo dejás vacío, sale a tu nombre.</p>
            {p.slots.slice(1).map((s, i) => (
              <div key={i} className="grid gap-3 border-t border-line pt-4">
                <p className={`text-[13px] font-semibold ${s.is_vip ? "text-gold-hi" : ""}`}>Acceso {i + 2} · {s.label}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Nombre y apellido" name={`a${i}_name`} />
                  <Field label="DNI" name={`a${i}_dni`} inputMode="numeric" pattern="[0-9.\s]{6,12}" />
                </div>
              </div>
            ))}
          </fieldset>
        )}

        {/* Pago */}
        <section aria-labelledby="pago" className="card grid gap-4 p-4 sm:p-5">
          <h2 id="pago" className="flex items-center gap-2 text-[13px] font-semibold"><CreditCard className="size-4 text-gold" /> Pago</h2>
          {p.sim ? (
            <p className="flex items-start gap-2 rounded-xl border border-gold/30 bg-gold/[0.06] px-3.5 py-3 text-[12.5px] leading-snug text-gold-hi">
              <FlaskConical className="mt-0.5 size-4 shrink-0" /> Pago simulado: no se cobra nada. En la versión final acá se paga con Mercado Pago.
            </p>
          ) : (
            <p className="text-[13px] text-mute">Vas a pagar con Mercado Pago.</p>
          )}
          <label className="flex items-start gap-3 text-[13px] text-mute">
            <input type="checkbox" name="terms" required className="mt-0.5 size-4 accent-[#d8b06a]" disabled={expired || busy} />
            <span>Acepto los <Link href="/terminos" className="text-cream underline underline-offset-2">términos y condiciones</Link> y confirmo que los asistentes son mayores de 18.</span>
          </label>
        </section>
        {err && <p className="text-[13px] text-err" role="alert">{err}</p>}
      </div>

      {/* Resumen + pagar */}
      <aside className="mt-6 lg:mt-0">
        <div className="card p-5 lg:sticky lg:top-24">
          <p className="label text-gold">Resumen</p>
          <p className="mt-3 font-semibold">{p.summary.title}</p>
          <p className="text-[12.5px] text-mute">{p.summary.date}</p>
          <ul className="mt-4 grid gap-2 border-t border-line pt-4 text-[14px]">
            {p.lines.map((l) => <li key={l.name} className="flex justify-between gap-3"><span className={l.is_vip ? "text-gold-hi" : ""}>{l.quantity} × {l.name}</span><span>{l.subtotal}</span></li>)}
          </ul>
          <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
            <span className="text-mute">Total</span><span className="display-n text-[30px] tabular-nums">{p.totalLabel}</span>
          </div>
          <button disabled={expired || busy} className="btn btn-gold mt-5 w-full"><Lock className="size-4" /> {busy ? "Confirmando…" : p.sim ? `Pagar ${p.totalLabel} (simulado)` : `Pagar ${p.totalLabel}`}</button>
          <button type="button" onClick={cancel} className="mt-3 w-full text-center text-[12.5px] text-mute underline-offset-2 hover:underline">Cancelar y liberar entradas</button>
        </div>
      </aside>
    </form>
  );
}

function Field({ label, hint, ...rest }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid content-start gap-1.5 text-[12.5px] font-semibold text-cream/85">
      {label}
      <input className="input" {...rest} />
      {hint && <span className="text-[11.5px] font-normal text-dim">{hint}</span>}
    </label>
  );
}

function useCountdown(iso: string) {
  const calc = () => Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [iso]);
  return left;
}
