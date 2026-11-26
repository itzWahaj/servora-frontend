import type { Metadata } from "next";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { CustomerRewardsClient } from "@/components/order/CustomerRewardsClient";
import { CustomerPageTransition } from "@/components/order/CustomerPageTransition";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (isReservedAppSlug(slug)) {
    return { title: "Not found — Servora" };
  }
  try {
    const restaurant = await fetchPublicRestaurant(slug);
    return {
      title: `Rewards — ${restaurant.name}`,
      description: `Loyalty rewards at ${restaurant.name}`,
    };
  } catch {
    return { title: "Rewards" };
  }
}

export default function RewardsPage() {
  return (
    <CustomerPageTransition>
      <CustomerRewardsClient />
    </CustomerPageTransition>
  );
}
