"use client";
import { usePathname, useRouter } from "next/navigation";

type Ev = { id: string; title: string; subtitle: string | null; campaign_mode: string };

/** Selector del evento con el que trabaja el panel (se guarda en ?e=). */
export function EventSelect({ events, current }: { events: Ev[]; current: string | null }) {
  const router = useRouter();
  const path = usePathname();
  if (events.length < 2) return null;
  return (
    <select aria-label="Evento" value={current ?? ""} onChange={(e) => router.push(`${path}?e=${e.target.value}`)}
      className="h-10 max-w-[220px] truncate rounded-full border border-line bg-ink-3 px-3 text-[12.5px] font-semibold text-cream focus:border-gold/70 focus:outline-none">
      {events.map((e) => <option key={e.id} value={e.id}>{e.title}{e.subtitle ? ` · ${e.subtitle}` : ""}{e.campaign_mode === "ARCHIVO" ? " (archivo)" : ""}</option>)}
    </select>
  );
}
