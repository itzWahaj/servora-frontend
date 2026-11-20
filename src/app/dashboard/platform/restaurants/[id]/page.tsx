import { Suspense } from "react";
import PlatformRestaurantDetail from "./platform-restaurant-detail";

export default function PlatformRestaurantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
          Loading restaurant…
        </div>
      }
    >
      <PlatformRestaurantDetail params={params} />
    </Suspense>
  );
}
