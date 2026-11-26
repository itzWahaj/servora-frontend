import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { CustomerCartProvider } from "@/lib/customer-cart";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { CustomerRewardsClient } from "@/components/order/CustomerRewardsClient";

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

async function RewardsContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (isReservedAppSlug(slug)) notFound();

  let restaurant;
  try {
    restaurant = await fetchPublicRestaurant(slug);
  } catch {
    notFound();
  }

  return (
    <TenantPublicProvider restaurant={restaurant}>
      <CustomerCartProvider restaurantId={restaurant.id}>
        <CustomerRewardsClient />
      </CustomerCartProvider>
    </TenantPublicProvider>
  );
}

export default function RewardsPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFFCF7] text-sm text-[#806D63]">
          Loading rewards…
        </div>
      }
    >
      <RewardsContent params={params} />
    </Suspense>
  );
}
