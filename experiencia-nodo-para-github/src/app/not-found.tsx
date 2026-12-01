import Link from "next/link";
import { PyramidMark } from "@/components/brand/BrandMarks";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <PyramidMark className="mx-auto h-14 w-16" />
        <h1 className="display mt-8 text-[44px]">No <span className="gold-text">encontrado</span></h1>
        <p className="mt-3 text-[14px] text-mute">La página que buscás no existe o se movió.</p>
        <div className="mt-8 flex justify-center gap-2.5">
          <Link href="/" className="btn btn-ghost">Inicio</Link>
          <Link href="/eventos" className="btn btn-gold">Ver eventos</Link>
        </div>
      </div>
    </main>
  );
}
