"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, CalendarDays, Images, Ticket } from "lucide-react";

/** Barra inferior tipo app (móvil): acceso directo a lo esencial de la tiquetera. */
export function BottomNav() {
  const path = usePathname();
  const items = [
    { href: "/", label: "Inicio", Icon: House, on: path === "/" },
    { href: "/eventos", label: "Eventos", Icon: CalendarDays, on: path.startsWith("/eventos") },
    { href: "/galeria", label: "Galería", Icon: Images, on: path.startsWith("/galeria") },
    { href: "/mis-accesos", label: "Mis accesos", Icon: Ticket, on: path.startsWith("/mis-accesos") },
  ];
  return (
    <nav aria-label="Accesos rápidos" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
      <ul className="mx-auto grid h-[62px] max-w-md grid-cols-4">
        {items.map(({ href, label, Icon, on }) => (
          <li key={href}>
            <Link href={href} aria-current={on ? "page" : undefined} className={`flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium ${on ? "text-gold-hi" : "text-mute"}`}>
              <Icon className="size-[21px]" strokeWidth={on ? 2 : 1.6} />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
