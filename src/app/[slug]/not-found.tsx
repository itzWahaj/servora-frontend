import Link from "next/link";

export default function TenantNotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#0E1210] px-6 text-center text-[#F4F1EC]">
      <p className="font-[family-name:var(--font-display)] text-3xl font-bold">
        Restaurant not found
      </p>
      <p className="mt-3 max-w-sm text-sm text-white/55">
        This restaurant storefront is missing or inactive. Check the link, or open Servora.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex h-11 items-center rounded-md bg-[#C4A35A] px-6 text-sm font-semibold text-[#0E1210]"
      >
        Back to Servora
      </Link>
    </main>
  );
}
