/** Estructura de navegación de la tiquetera (menús desplegables). */
export type Featured = { slug: string; title: string; sub: string; dateLabel: string; priceLabel: string | null };

export type NavItem = { label: string; href: string; desc?: string; img?: string; tag?: string };
export type NavGroup = { key: string; label: string; href?: string; items?: NavItem[] };

export function navGroups(f: Featured | null): NavGroup[] {
  return [
    {
      key: "eventos",
      label: "Eventos",
      items: [
        ...(f
          ? [{ label: `${f.title} · ${f.sub}`, href: `/eventos/${f.slug}`, desc: f.dateLabel, img: "/fotos/hero-piramide-m.jpg", tag: "En venta" }]
          : []),
        { label: "Nodo House", href: "/#ecosistema", desc: "Fecha a anunciar", img: "/fotos/club.jpg", tag: "Pronto" },
        { label: "Todos los eventos", href: "/eventos" },
      ],
    },
    {
      key: "ecosistema",
      label: "Ecosistema",
      items: [
        { label: "Nodo Central", href: "/#ecosistema", desc: "Formato insignia", img: "/fotos/dj-humo.jpg" },
        { label: "Nodo House", href: "/#ecosistema", desc: "Formato club", img: "/fotos/silueta.jpg" },
        { label: "Nodo Umbral", href: "/#ecosistema", desc: "En desarrollo", img: "/fotos/humo.jpg" },
      ],
    },
    { key: "galeria", label: "Galería", href: "/galeria" },
    {
      key: "ayuda",
      label: "Ayuda",
      items: [
        { label: "Preguntas frecuentes", href: "/ayuda" },
        { label: "Cómo funciona tu QR", href: "/ayuda#qr" },
        { label: "Términos y condiciones", href: "/terminos" },
        { label: "Contacto", href: "/ayuda#contacto" },
      ],
    },
  ];
}
