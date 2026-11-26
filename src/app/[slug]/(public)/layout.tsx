import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { LandingShell } from "@/components/landing/LandingShell";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

async function PublicProviders({
  children,
  params,
}: {
  children: React.ReactNode;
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
      <LandingShell>{children}</LandingShell>
    </TenantPublicProvider>
  );
}

export default function PublicLandingLayout({
  children,
  params,
}: LayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0E1210] text-sm text-white/50">
          Loading…
        </div>
      }
    >
      <PublicProviders params={params}>{children}</PublicProviders>
    </Suspense>
  );
}
