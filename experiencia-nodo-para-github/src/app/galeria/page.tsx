import { PageShell } from "@/components/tq/PageShell";
import { Gallery } from "@/components/tq/Gallery";

export const dynamic = "force-dynamic";
export const metadata = { title: "Galería" };

const PHOTOS = ["multitud-confetti", "escenario", "dj-rojo", "silueta", "manos", "haces", "multitud-naranja", "circulo", "dj-humo", "club", "humo"].map((f) => `/fotos/${f}.jpg`);

export default function Galeria() {
  return (
    <PageShell kicker="Lo que vas a vivir" title="Galería" wide>
      <div className="mb-5 flex flex-wrap gap-2">
        <span className="chip chip-gold">Referencias</span>
        <span className="chip text-dim">Edición I · próximamente</span>
      </div>
      <Gallery photos={PHOTOS} />
      <p className="mt-6 text-[11.5px] text-dim">Imágenes de referencia (Unsplash). Se reemplazan por fotos propias después de la primera edición.</p>
    </PageShell>
  );
}
