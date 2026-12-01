"use client";
import { useActionState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";

/**
 * Envía un formulario a una Server Action SIN que React lo vacíe después
 * (si hay un error, lo que escribiste queda ahí para corregirlo).
 */
export function useFormAction(fn: (prev: ActionState, fd: FormData) => Promise<ActionState>, initial: ActionState = {}) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(fn, initial);
  const [, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(() => dispatch(fd));
  };
  return [state, onSubmit, pending] as const;
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`grid content-start gap-1.5 ${className}`}>
      <span className="text-[12px] font-semibold text-mute">{label}</span>
      {children}
      {hint && <span className="text-[11.5px] leading-snug text-dim">{hint}</span>}
    </label>
  );
}

export function Toggle({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/8 bg-ink-3/60 px-3.5 py-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span aria-hidden className="relative mt-0.5 h-5 w-9 shrink-0 rounded-full bg-white/12 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-cream/70 after:transition-transform peer-checked:bg-gold peer-checked:after:translate-x-4 peer-checked:after:bg-ink peer-focus-visible:ring-2 peer-focus-visible:ring-gold/60" />
      <span className="grid gap-0.5">
        <span className="text-[13.5px] text-cream">{label}</span>
        {hint && <span className="text-[11.5px] leading-snug text-dim">{hint}</span>}
      </span>
    </label>
  );
}

export function Submit({ children, pending, className = "" }: { children: React.ReactNode; pending: boolean; className?: string }) {
  return (
    <button disabled={pending} className={`btn btn-gold ${className}`}>
      {pending && <Loader2 className="size-4 animate-spin" />} {children}
    </button>
  );
}

export function FormMsg({ state }: { state: ActionState }) {
  if (state.error) return <p role="alert" className="text-[13px] text-err">{state.error}</p>;
  if (state.ok && state.msg) return <p role="status" className="flex items-center gap-1.5 text-[13px] text-gold-hi"><Check className="size-4" /> {state.msg}</p>;
  return null;
}
