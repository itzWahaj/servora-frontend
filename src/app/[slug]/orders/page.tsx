import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { CustomerOrdersClient } from "@/components/order/CustomerOrdersClient";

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
      title: `Orders — ${restaurant.name}`,
      description: `Order history at ${restaurant.name}`,
    };
  } catch {
    return { title: "Orders" };
  }
}

async function OrdersContent({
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
      <CustomerOrdersClient />
    </TenantPublicProvider>
  );
}

export default function OrdersPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFFCF7] text-sm text-[#806D63]">
          Loading orders…
        </div>
      }
    >
      <OrdersContent params={params} />
    </Suspense>
  );
}
