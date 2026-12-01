"use client";
import { useState, useTransition } from "react";
import { Ban, Loader2 } from "lucide-react";
import { revokeTicket } from "@/app/admin/actions";

/** Anular un acceso: pide confirmación y opcionalmente devuelve el cupo al lote. */
export function RevokeButton({ id, code, courtesy }: { id: string; code: string; courtesy: boolean }) {
  const [open, setOpen] = useState(false);
  const [back, setBack] = useState(true);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-[12px] text-err hover:border-err/60"><Ban className="size-3.5" /> Anular</button>;
  return (
    <div className="grid gap-2 rounded-xl border border-err/40 bg-err/[0.06] p-3 text-[12.5px]">
      <p>¿Anular <b>{code}</b>? El QR deja de servir.</p>
      {!courtesy && <label className="flex items-center gap-2"><input type="checkbox" checked={back} onChange={(e) => setBack(e.target.checked)} className="accent-[#d8b06a]" /> Devolver el cupo al lote</label>}
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={() => start(async () => { const r = await revokeTicket(id, back && !courtesy); if (r.error) setErr(r.error); else setOpen(false); })}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-err px-3 font-semibold text-ink">{pending && <Loader2 className="size-3.5 animate-spin" />} Confirmar</button>
        <button type="button" onClick={() => setOpen(false)} className="h-8 rounded-full border border-line px-3">Cancelar</button>
      </div>
      {err && <p role="alert" className="text-err">{err}</p>}
    </div>
  );
}
