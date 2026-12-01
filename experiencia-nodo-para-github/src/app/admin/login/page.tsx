import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { demoHint, getSession } from "@/lib/auth";
import { StaffLogin } from "@/components/staff/StaffLogin";

export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  const s = await getSession();
  if (s?.role === "ADMIN") redirect("/admin");
  return <StaffLogin area="admin" demoHint={demoHint("admin")} />;
}
