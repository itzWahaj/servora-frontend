import { redirect } from "next/navigation";

export default function LegacyPlatformAuditRedirect() {
  redirect("/platform/audit");
}
