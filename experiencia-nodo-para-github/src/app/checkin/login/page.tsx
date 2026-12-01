import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoHint, getSession } from "@/lib/auth";
import { StaffLogin } from "@/components/staff/StaffLogin";

export const metadata: Metadata = { title: "Puerta", robots: { index: false, follow: false } };

export default async function CheckinLogin() {
  if (await getSession()) redirect("/checkin");
  return <StaffLogin area="checkin" demoHint={demoHint("checkin")} />;
}
