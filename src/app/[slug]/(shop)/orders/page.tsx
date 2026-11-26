import type { Metadata } from "next";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { CustomerOrdersClient } from "@/components/order/CustomerOrdersClient";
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
      title: `Orders — ${restaurant.name}`,
      description: `Order history at ${restaurant.name}`,
    };
  } catch {
    return { title: "Orders" };
  }
}

export default function OrdersPage() {
  return (
    <CustomerPageTransition>
      <CustomerOrdersClient />
    </CustomerPageTransition>
  );
}
