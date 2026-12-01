import type { Metadata, Viewport } from "next";
import { requirePage } from "@/lib/auth";
import { doorEvents } from "@/lib/checkin";
import { DEMO } from "@/lib/demo";
import { DoorScanner } from "@/components/staff/DoorScanner";

export const metadata: Metadata = { title: "Puerta", robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: "#070605", colorScheme: "dark", viewportFit: "cover" };

export default async function Checkin() {
  const s = await requirePage("checkin");
  const events = await doorEvents();
  return <DoorScanner events={events} staff={s.name} isAdmin={s.role === "ADMIN"} demo={DEMO} />;
}
