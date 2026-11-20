import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import {
  fetchPublicRestaurant,
  tenantLinks,
} from "@/lib/tenant-public";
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

async function TenantPublicContent({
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
      <LandingPage />
    </TenantPublicProvider>
  );
}

export default function TenantPublicPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0E1210] text-sm text-white/50">
          Loading…
        </div>
      }
    >
      <TenantPublicContent params={params} />
    </Suspense>
  );
}
