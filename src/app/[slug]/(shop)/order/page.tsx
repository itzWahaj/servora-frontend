import type { Metadata } from "next";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { OrderOnlineClient } from "@/components/order/OrderOnlineClient";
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
      title: `Order now — ${restaurant.name}`,
      description: `Pickup & delivery from ${restaurant.name}`,
    };
  } catch {
    return { title: "Order now" };
  }
}

export default function OrderOnlinePage() {
  return (
    <CustomerPageTransition>
      <OrderOnlineClient />
    </CustomerPageTransition>
  );
}
