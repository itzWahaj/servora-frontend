import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** Legacy `/order` path — keep bookmarks working. */
export default async function OrderRedirectPage({ params }: PageProps) {
  const { slug } = await params;
  redirect(`/${slug}/menu`);
}
