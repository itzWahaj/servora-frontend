import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { LandingAppClient } from "@/components/landing/LandingAppClient";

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

async function AppContent({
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
      <LandingAppClient />
    </TenantPublicProvider>
  );
}

export default function RestaurantAppPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0E1210] text-sm text-white/50">
          Loading app…
        </div>
      }
    >
      <AppContent params={params} />
    </Suspense>
  );
}
