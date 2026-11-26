"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import type { CustomerProfile } from "@/lib/customer-order-api";
import {
  CustomerShellNav,
  type CustomerShellTab,
} from "@/components/order/CustomerShellNav";

type Props = {
  title: string;
  subtitle?: string;
  customer: CustomerProfile | null;
  active: CustomerShellTab;
  onOpenProfile?: () => void;
  onOpenAuth?: () => void;
  backHref?: string;
};

export function CustomerAccountChrome({
  title,
  subtitle,
  customer,
  active,
  onOpenProfile,
  onOpenAuth,
  backHref,
}: Props) {
  const { restaurant, basePath } = useTenantPublic();
  const back = backHref ?? `${basePath}/menu`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9DED5] bg-[#FFFCF7]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href={back}
            transitionTypes={["nav-back"]}
            className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2"
            aria-label="Back to menu"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-[family-name:var(--font-display)] text-base font-bold leading-tight sm:text-lg">
              {title}
            </h1>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
              {subtitle || restaurant.name}
            </p>
          </div>
        </div>

        <CustomerShellNav
          customer={customer}
          active={active}
          onOpenProfile={onOpenProfile}
          onOpenAuth={onOpenAuth}
        />
      </div>
    </header>
  );
}
