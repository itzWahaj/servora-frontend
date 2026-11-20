import type { Metadata } from "next";
import { ExploreRestaurantsPage } from "@/components/servora/ExploreRestaurantsPage";
import {
  fetchPublicRestaurants,
  type PublicRestaurant,
} from "@/lib/tenant-public";

export const metadata: Metadata = {
  title: "Explore restaurants",
  description:
    "Browse every active restaurant guest site on Servora — menus, hours, and visit info.",
};

export default async function ExplorePage() {
  let restaurants: PublicRestaurant[] = [];
  let error: string | null = null;
  try {
    restaurants = await fetchPublicRestaurants();
  } catch {
    error =
      "Could not load restaurants right now. Check that the API is reachable, then refresh.";
  }

  return (
    <ExploreRestaurantsPage restaurants={restaurants} error={error} />
  );
}
