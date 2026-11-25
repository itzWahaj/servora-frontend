import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { CustomerCartProvider } from "@/lib/customer-cart";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { OrderOnlineClient } from "@/components/order/OrderOnlineClient";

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
      title: `Order online — ${restaurant.name}`,
      description: `Pickup & delivery from ${restaurant.name}`,
    };
  } catch {
    return { title: "Order online" };
  }
}

async function OrderContent({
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
        <OrderOnlineClient />
      </CustomerCartProvider>
    </TenantPublicProvider>
  );
}

export default function OrderOnlinePage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFFCF7] text-sm text-[#806D63]">
          Loading menu…
        </div>
      }
    >
      <OrderContent params={params} />
    </Suspense>
  );
}
