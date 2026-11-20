import { Suspense } from "react";
import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function LegacyRestaurantsRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/${slug}`);
  return null;
}

/** Legacy path — /restaurants/slug → /slug */
export default function LegacyRestaurantsRedirectPage({ params }: PageProps) {
  return (
    <Suspense fallback={null}>
      <LegacyRestaurantsRedirect params={params} />
    </Suspense>
  );
}
