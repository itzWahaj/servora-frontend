import type { Metadata } from "next";
import { Suspense } from "react";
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

async function ExploreContent() {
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

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0A0C0B] text-sm text-white/50">
          Loading restaurants…
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
