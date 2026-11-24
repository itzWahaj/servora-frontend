import { redirect } from "next/navigation";

export default function LegacyPlatformUsersRedirect() {
  redirect("/platform/users");
}
