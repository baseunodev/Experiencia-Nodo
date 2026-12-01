import Link from "next/link";
import { Instagram } from "lucide-react";
import { Logo } from "@/components/brand/BrandMarks";

export function Footer({ padBottom = true }: { padBottom?: boolean }) {
  const cols: [string, [string, string][]][] = [
    ["Entradas", [["Eventos", "/eventos"], ["Mis accesos", "/mis-accesos"], ["Cómo funciona tu QR", "/ayuda#qr"]]],
    ["Nodo", [["Ecosistema", "/#ecosistema"], ["Galería", "/galeria"]]],
    ["Ayuda", [["Preguntas frecuentes", "/ayuda"], ["Contacto", "/ayuda#contacto"], ["Términos y condiciones", "/terminos"]]],
  ];
  return (
    <footer className={`border-t border-line bg-ink ${padBottom ? "pb-[calc(62px+env(safe-area-inset-bottom))] lg:pb-0" : ""}`}>
      <div className="wrap grid gap-10 py-12 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[13px] text-mute">Tiquetera oficial. Corrientes, Argentina.</p>
          <a href="https://instagram.com" target="_blank" rel="noreferrer" className="mt-5 inline-flex size-10 items-center justify-center rounded-full border border-line text-cream hover:border-gold/60" aria-label="Instagram">
            <Instagram className="size-[18px]" />
          </a>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {cols.map(([t, links]) => (
            <div key={t}>
              <p className="label text-gold">{t}</p>
              <ul className="mt-3 grid gap-2.5">
                {links.map(([l, h]) => <li key={l}><Link href={h} className="text-[13.5px] text-cream/80 hover:text-cream">{l}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-2 border-t border-line py-5 text-[11.5px] text-dim">
        <span>© {new Date().getFullYear()} Experiencia NODO</span>
        <span>Fotos de referencia: Unsplash (se reemplazan por material propio)</span>
      </div>
    </footer>
  );
}
