import { loadFeatured } from "@/lib/site";
import { TopBar } from "./TopBar";
import { Footer } from "./Footer";
import { BottomNav } from "./BottomNav";
import { Reveal } from "./Reveal";

/** Estructura común de páginas internas: barra superior, contenido, pie y barra inferior móvil. */
export async function PageShell({ title, kicker, children, wide = false }: { title: React.ReactNode; kicker?: string; children: React.ReactNode; wide?: boolean }) {
  const { featured } = await loadFeatured();
  return (
    <>
      <TopBar featured={featured} />
      <main className={`wrap pb-16 pt-[92px] lg:pt-[120px] ${wide ? "" : "max-w-[880px]"}`}>
        {kicker && <p className="label text-gold">{kicker}</p>}
        <h1 className="display mt-3 text-[clamp(38px,10vw,84px)]">{title}</h1>
        <div className="mt-8">{children}</div>
      </main>
      <Footer />
      <BottomNav />
      <Reveal />
    </>
  );
}
