import { PageShell } from "@/components/tq/PageShell";
import { MyAccessForm } from "@/components/tq/MyAccessForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis accesos", robots: { index: false } };

export default function MisAccesos() {
  return (
    <PageShell kicker="Tu cuenta" title={<>Mis <span className="gold-text">accesos</span></>}>
      <MyAccessForm />
    </PageShell>
  );
}
