import { useId } from "react";

/**
 * Isotipo NODO: pirámide segmentada en 3 bloques (las juntas = LED).
 * Proporción fija; usar siempre desde acá.
 */
export function PyramidMark({ className = "size-6", tone = "gold" }: { className?: string; tone?: "gold" | "cream" | "ink" }) {
  const id = useId().replace(/:/g, "");
  const H = 88, half = 50, cx = 50;
  const cuts: [number, number][] = [[0, 0.34], [0.4, 0.65], [0.71, 1]];
  const x = (f: number) => half * f;
  const fill = tone === "gold" ? `url(#g${id})` : tone === "cream" ? "#f1eadb" : "#070605";
  return (
    <svg viewBox="0 0 100 88" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f6e3b4" />
          <stop offset="0.5" stopColor="#d8b06a" />
          <stop offset="1" stopColor="#9c743a" />
        </linearGradient>
      </defs>
      {cuts.map(([a, b], i) =>
        a === 0 ? (
          <polygon key={i} points={`${cx},0 ${cx + x(b)},${b * H} ${cx - x(b)},${b * H}`} fill={fill} />
        ) : (
          <polygon key={i} points={`${cx - x(a)},${a * H} ${cx + x(a)},${a * H} ${cx + x(b)},${b * H} ${cx - x(b)},${b * H}`} fill={fill} />
        ),
      )}
    </svg>
  );
}

/** Logotipo: isotipo + "NODO" + bajada pequeña. */
export function Logo({ sub = "Experiencia", className = "" }: { sub?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <PyramidMark className="h-[22px] w-[25px]" />
      <span className="leading-none">
        <span className="block text-[8.5px] font-semibold uppercase tracking-[0.32em] text-mute">{sub}</span>
        <span className="display block text-[19px] tracking-[0.02em] text-cream">NODO</span>
      </span>
    </span>
  );
}
