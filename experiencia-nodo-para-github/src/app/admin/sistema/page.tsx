import type { Metadata } from "next";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { authConfig, requirePage } from "@/lib/auth";
import { pickEvent } from "@/lib/admin";
import { DEMO } from "@/lib/demo";
import { AdminShell, Panel } from "@/components/staff/AdminShell";
import { ResetForm } from "@/components/staff/ResetForm";

export const metadata: Metadata = { title: "Sistema · Panel", robots: { index: false, follow: false } };

export default async function AdminSistema({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const s = await requirePage("admin");
  const { e } = await searchParams;
  const { events, current } = await pickEvent(e);
  const cfg = authConfig();
  const simulation = process.env.NEXT_PUBLIC_SIMULATION_MODE !== "false";
  return (
    <AdminShell s={s} tab="sistema" events={events} current={current}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2 lg:items-start">
        <Panel title="Modo actual">
          <p className="display-n text-[26px] text-gold-hi">{simulation ? "SIMULACIÓN ACTIVA" : "PAGOS REALES"}</p>
          <p className="mt-2 text-[13px] text-mute">{simulation ? "Las compras no cobran: sirven para probar todo el circuito (reserva, pase QR, puerta)." : "Las compras se cobran con Mercado Pago."}</p>
          <ul className="mt-5 grid gap-2 text-[13px]">
            <Check ok={!DEMO} label={DEMO ? "Base de datos: sin conectar (modo demo)" : "Base de datos conectada"} />
            <Check ok={cfg.secret} label="Clave de firma de sesiones (AUTH_SESSION_SECRET)" />
            <Check ok={cfg.admin} label="Clave del panel (ADMIN_PASSCODE)" />
            <Check ok={cfg.door} label="Clave de puerta (DOOR_STAFF_PASSCODE)" />
          </ul>
          {cfg.demoFallback && (!cfg.admin || !cfg.door) && <p className="mt-3 text-[12px] text-dim">Sin claves propias se usan las de prueba del modo demo. Cargalas en Vercel → Settings → Environment Variables.</p>}
        </Panel>
        <Panel title="Mercado Pago" sub="Próxima etapa">
          <p className="text-[13px] leading-relaxed text-mute">La base ya guarda reservas con vencimiento y estados de pago pendiente. Para cobrar de verdad falta cargar las credenciales de Mercado Pago (Checkout Pro) y apagar la simulación.</p>
          <ul className="mt-4 grid gap-2 text-[13px]">
            <Check ok={false} label="MP_ACCESS_TOKEN" />
            <Check ok={false} label="Webhook de confirmación de pago" />
          </ul>
        </Panel>
        <Panel title="Datos de prueba" sub="Usalo antes de abrir la venta real." className="lg:col-span-2">
          <ResetForm />
        </Panel>
      </div>
    </AdminShell>
  );
}

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {ok ? <CheckCircle2 className="size-4 shrink-0 text-gold" /> : <CircleAlert className="size-4 shrink-0 text-dim" />}
      <span className={ok ? "text-cream" : "text-mute"}>{label}</span>
    </li>
  );
}
