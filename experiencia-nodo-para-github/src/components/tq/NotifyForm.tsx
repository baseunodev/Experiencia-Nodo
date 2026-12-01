"use client";
import { useState } from "react";
import { Bell, Check } from "lucide-react";

/** "Avisame": deja el email para un formato/fecha sin venta abierta. */
export function NotifyForm({ targetFormat, eventId }: { targetFormat: "NODO_HOUSE" | "UMBRAL" | "PROXIMA_EDICION" | "NODO_CENTRAL"; eventId?: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  if (state === "done")
    return <p className="inline-flex items-center gap-2 text-[13px] text-gold-hi"><Check className="size-4" /> Listo, te avisamos.</p>;

  if (!open)
    return <button type="button" onClick={() => setOpen(true)} className="btn btn-ghost h-10 px-4 text-[12px]"><Bell className="size-4" /> Avisame</button>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    setState("sending"); setMsg("");
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ event_id: eventId ?? null, target_format: targetFormat, full_name: "Sin nombre", email }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "No pudimos registrarte.");
      setState("done");
    } catch (err) { setMsg(err instanceof Error ? err.message : "Error"); setState("error"); }
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-sm gap-2">
      <input name="email" type="email" required autoFocus placeholder="Tu email" aria-label="Email" className="input h-10 flex-1 rounded-full text-[14px]" />
      <button className="btn btn-gold h-10 px-4 text-[12px]" disabled={state === "sending"}>{state === "sending" ? "…" : "Avisame"}</button>
      {msg && <p className="sr-only" role="alert">{msg}</p>}
    </form>
  );
}
