const TZ = "America/Argentina/Buenos_Aires";

export function formatARS(n: number): string {
  return "$" + Math.round(n).toLocaleString("es-AR");
}

function clean(s: string) {
  return s.replace(/\./g, "").toUpperCase();
}

/** "SÁB 14 MAR 2027" */
export function formatEventDate(iso: string): string {
  const d = new Date(iso);
  const wd = new Intl.DateTimeFormat("es-AR", { weekday: "short", timeZone: TZ }).format(d);
  const day = new Intl.DateTimeFormat("es-AR", { day: "2-digit", timeZone: TZ }).format(d);
  const mon = new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: TZ }).format(d);
  const yr = new Intl.DateTimeFormat("es-AR", { year: "numeric", timeZone: TZ }).format(d);
  return `${clean(wd)} ${day} ${clean(mon)} ${yr}`;
}

/** "23:30 HS" */
export function formatEventTime(iso: string): string {
  const t = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ }).format(new Date(iso));
  return `${t} HS`;
}

export function venueLabel(e: { venue_name: string | null; city: string }): string {
  return e.venue_name ? e.venue_name.toUpperCase() : "LOCACIÓN POR CONFIRMAR";
}

export const FORMAT_LABEL: Record<string, string> = {
  NODO_CENTRAL: "NODO CENTRAL",
  NODO_HOUSE: "NODO HOUSE",
  UMBRAL: "UMBRAL",
};

/** Partes de fecha para bloques de calendario: { wd: "VIE", day: "15", mon: "ENE", yr: "2027" } */
export function dateParts(iso: string) {
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => clean(new Intl.DateTimeFormat("es-AR", { ...o, timeZone: TZ }).format(d));
  return { wd: f({ weekday: "short" }), day: f({ day: "2-digit" }), mon: f({ month: "short" }), yr: f({ year: "numeric" }) };
}
