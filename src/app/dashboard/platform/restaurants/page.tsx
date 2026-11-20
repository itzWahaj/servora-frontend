import { redirect } from "next/navigation";

export default function LegacyPlatformRestaurantsRedirect() {
  redirect("/platform/restaurants");
}
