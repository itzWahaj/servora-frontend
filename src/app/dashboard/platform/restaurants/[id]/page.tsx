import { Suspense } from "react";
import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ id: string }>;
};

async function LegacyPlatformRestaurantRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/platform/restaurants/${id}`);
  return null;
}

export default function LegacyPlatformRestaurantRedirectPage({
  params,
}: PageProps) {
  return (
    <Suspense fallback={null}>
      <LegacyPlatformRestaurantRedirect params={params} />
    </Suspense>
  );
}
