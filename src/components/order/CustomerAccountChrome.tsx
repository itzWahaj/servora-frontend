"use client";

import Link from "next/link";
import { ArrowLeft, Gift, ShoppingBag, User } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import type { CustomerProfile } from "@/lib/customer-order-api";
import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  customer: CustomerProfile | null;
  active: "rewards" | "orders" | "order";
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
  const back = backHref ?? `${basePath}/order`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E9DED5] bg-[#FFFCF7]/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={back}
            className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-bold leading-tight">
              {title}
            </h1>
            <p className="text-[10px] font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
              {subtitle || restaurant.name}
            </p>
          </div>
        </div>

        {customer ? (
          <nav
            aria-label="Account"
            className="flex items-center gap-1 rounded-full border border-[#E9DED5] bg-white p-1"
          >
            <Link
              href={`${basePath}/rewards`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition",
                active === "rewards"
                  ? "bg-[#3A2018] text-white"
                  : "text-[#3A2018] hover:bg-[#F5EDE4]"
              )}
            >
              <Gift
                className={cn(
                  "h-3.5 w-3.5",
                  active === "rewards" ? "text-[#D9A51C]" : "text-[#D9A51C]"
                )}
              />
              <span className="hidden sm:inline">Rewards</span>
            </Link>
            <Link
              href={`${basePath}/orders`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition",
                active === "orders"
                  ? "bg-[#3A2018] text-white"
                  : "text-[#3A2018] hover:bg-[#F5EDE4]"
              )}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Orders</span>
            </Link>
            <button
              type="button"
              title={customer.full_name || customer.email}
              onClick={onOpenProfile}
              className="inline-flex max-w-[9rem] items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] transition hover:bg-[#F5EDE4]"
            >
              <User className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {customer.full_name?.split(" ")[0] || "Profile"}
              </span>
            </button>
          </nav>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-full border border-[#E9DED5] bg-white px-3 py-1.5 text-xs font-semibold text-[#2B1A15]"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
}
