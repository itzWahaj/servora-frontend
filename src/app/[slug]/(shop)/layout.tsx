import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TenantPublicProvider } from "@/lib/tenant-public-context";
import { CustomerCartProvider } from "@/lib/customer-cart";
import { fetchPublicRestaurant } from "@/lib/tenant-public";
import { isReservedAppSlug } from "@/lib/reserved-slugs";
import { ShopShell } from "@/components/order/ShopShell";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

async function ShopProviders({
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
      <CustomerCartProvider restaurantId={restaurant.id}>
        <ShopShell>{children}</ShopShell>
      </CustomerCartProvider>
    </TenantPublicProvider>
  );
}

export default function ShopLayout({ children, params }: LayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FFFCF7] text-sm text-[#806D63]">
          Loading…
        </div>
      }
    >
      <ShopProviders params={params}>{children}</ShopProviders>
    </Suspense>
  );
}
