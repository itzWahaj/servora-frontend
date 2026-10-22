import { DashboardShell } from "@/components/layout/DashboardShell";

/** Auth gate delays the page segment — skip instant-nav validation */
export const instant = false;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
