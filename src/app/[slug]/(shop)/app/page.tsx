import type { Metadata } from "next";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { CustomerAppClient } from "@/components/order/CustomerAppClient";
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
      title: `Download the app — ${restaurant.name}`,
      description: `Get the ${restaurant.name} Android app for menus and ordering.`,
    };
  } catch {
    return { title: "Download the app" };
  }
}

export default function RestaurantAppPage() {
  return (
    <CustomerPageTransition>
      <CustomerAppClient />
    </CustomerPageTransition>
  );
}
