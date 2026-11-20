import { Suspense } from "react";
import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function LegacyTenantRedirect({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/${slug}`);
  return null;
}

/** Legacy short path — /r/slug → /slug */
export default function LegacyTenantRedirectPage({ params }: PageProps) {
  return (
    <Suspense fallback={null}>
      <LegacyTenantRedirect params={params} />
    </Suspense>
  );
}
