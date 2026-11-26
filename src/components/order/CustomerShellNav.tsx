"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, ShoppingBag, Smartphone, UtensilsCrossed, User } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import type { CustomerProfile } from "@/lib/customer-order-api";
import { cn } from "@/lib/utils";

export type CustomerShellTab = "order" | "rewards" | "orders" | "app";

const TAB_ORDER: CustomerShellTab[] = ["order", "rewards", "orders", "app"];

function tabFromPath(pathname: string, basePath: string): CustomerShellTab {
  if (pathname.startsWith(`${basePath}/rewards`)) return "rewards";
  if (pathname.startsWith(`${basePath}/orders`)) return "orders";
  if (pathname.startsWith(`${basePath}/app`)) return "app";
  return "order";
}

function transitionTypes(
  from: CustomerShellTab,
  to: CustomerShellTab
): string[] {
  const a = TAB_ORDER.indexOf(from);
  const b = TAB_ORDER.indexOf(to);
  if (a === b) return ["nav-fade"];
  return b > a ? ["nav-forward"] : ["nav-back"];
}

type Props = {
  customer: CustomerProfile | null;
  active?: CustomerShellTab;
  onOpenProfile?: () => void;
  onOpenAuth?: () => void;
  /** Compact icons-only on very small screens still show labels from sm up */
  className?: string;
};

export function CustomerShellNav({
  customer,
  active: activeProp,
  onOpenProfile,
  onOpenAuth,
  className,
}: Props) {
  const { basePath } = useTenantPublic();
  const pathname = usePathname() || "";
  const active = activeProp ?? tabFromPath(pathname, basePath);

  const linkClass = (tab: CustomerShellTab) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition",
      active === tab
        ? "bg-[#3A2018] text-white shadow-sm"
        : "text-[#3A2018] hover:bg-[#F5EDE4]"
    );

  return (
    <nav
      aria-label="Account"
      className={cn(
        "flex items-center gap-0.5 rounded-full border border-[#E9DED5] bg-white p-1 sm:gap-1",
        className
      )}
    >
      <Link
        href={`${basePath}/order`}
        transitionTypes={transitionTypes(active, "order")}
        className={linkClass("order")}
        aria-current={active === "order" ? "page" : undefined}
      >
        <UtensilsCrossed className="h-3.5 w-3.5 text-[#D9A51C]" />
        <span className="hidden sm:inline">Order</span>
      </Link>
      {customer ? (
        <>
          <Link
            href={`${basePath}/rewards`}
            transitionTypes={transitionTypes(active, "rewards")}
            className={linkClass("rewards")}
            aria-current={active === "rewards" ? "page" : undefined}
          >
            <Gift className="h-3.5 w-3.5 text-[#D9A51C]" />
            <span className="hidden sm:inline">Rewards</span>
            {(customer.loyalty_points ?? 0) > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  active === "rewards"
                    ? "bg-white/20 text-white"
                    : "bg-[#D9A51C]/25 text-[#3A2018]"
                )}
              >
                {customer.loyalty_points}
              </span>
            ) : null}
          </Link>
          <Link
            href={`${basePath}/orders`}
            transitionTypes={transitionTypes(active, "orders")}
            className={linkClass("orders")}
            aria-current={active === "orders" ? "page" : undefined}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Orders</span>
          </Link>
        </>
      ) : null}
      <Link
        href={`${basePath}/app`}
        transitionTypes={transitionTypes(active, "app")}
        className={linkClass("app")}
        aria-current={active === "app" ? "page" : undefined}
      >
        <Smartphone className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">App</span>
      </Link>
      {customer ? (
        <button
          type="button"
          title={customer.full_name || customer.email}
          onClick={onOpenProfile}
          className="inline-flex max-w-[7.5rem] items-center gap-1.5 rounded-full bg-[#3A2018] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2B1A15] sm:max-w-[9rem]"
        >
          <User className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            {customer.full_name?.split(" ")[0] || "Profile"}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onOpenAuth}
          className="rounded-full bg-[#3A2018] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition hover:bg-[#2B1A15]"
        >
          <span className="sm:hidden">Sign in</span>
          <span className="hidden sm:inline">Sign in</span>
        </button>
      )}
    </nav>
  );
}
