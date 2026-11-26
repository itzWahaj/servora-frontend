import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { CustomerPageTransition } from "@/components/order/CustomerPageTransition";
import { fetchPublicRestaurant, tenantLinks } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";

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
    const links = tenantLinks(restaurant);
    return {
      title: `${restaurant.name} — Menu, hours & visit`,
      description: links.description,
    };
  } catch {
    return {
      title: "Restaurant not found — Servora",
    };
  }
}

export default function TenantPublicPage() {
  return (
    <CustomerPageTransition>
      <LandingPage />
    </CustomerPageTransition>
  );
}
