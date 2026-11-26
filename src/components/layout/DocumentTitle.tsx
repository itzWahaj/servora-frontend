"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useRestaurant } from "@/lib/store";
import { mediaUrl } from "@/lib/mediaUrl";

const PAGE_LABEL: Array<{ match: RegExp; label: string }> = [
  { match: /^\/dashboard\/waiter/, label: "Waiter POS" },
  { match: /^\/dashboard\/kitchen/, label: "Kitchen" },
  { match: /^\/dashboard\/orders/, label: "Live Orders" },
  { match: /^\/dashboard\/menu/, label: "Menu" },
  { match: /^\/dashboard\/customers/, label: "Customers" },
  { match: /^\/dashboard\/analytics\/audit/, label: "Order audit" },
  { match: /^\/dashboard\/analytics/, label: "Analytics" },
  { match: /^\/dashboard\/staff/, label: "Staff" },
  { match: /^\/dashboard\/tables/, label: "Tables" },
  { match: /^\/dashboard\/vouchers/, label: "Vouchers" },
  { match: /^\/dashboard\/rewards/, label: "Rewards" },
  { match: /^\/dashboard\/settings/, label: "Settings" },
  { match: /^\/dashboard\/?$/, label: "Operations" },
  { match: /^\/platform/, label: "Platform" },
];

function pageLabel(pathname: string): string {
  for (const row of PAGE_LABEL) {
    if (row.match.test(pathname)) return row.label;
  }
  if (pathname.startsWith("/dashboard")) return "Operations";
  return "";
}

function setFavicon(href: string) {
  let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = href.endsWith(".svg") ? "image/svg+xml" : "image/png";
  link.href = href;
}

/** Browser tab title + favicon follow the active restaurant (not Servora). */
export function DocumentTitle() {
  const pathname = usePathname();
  const { restaurant, user } = useRestaurant();
  const isPlatform =
    pathname.startsWith("/platform") || Boolean(user?.isPlatformAdmin);

  useEffect(() => {
    const section = pageLabel(pathname);

    if (pathname.startsWith("/platform") || (isPlatform && !restaurant.name)) {
      document.title = section
        ? `${section} · Servora`
        : "Servora";
      setFavicon("/servora-mark.svg");
      return;
    }

    const name = (restaurant.name || "").trim() || "Restaurant";
    document.title = section ? `${name} — ${section}` : name;

    const logo = mediaUrl(restaurant.logo_url || "");
    setFavicon(logo || "/servora-mark.svg");
  }, [
    pathname,
    restaurant.name,
    restaurant.logo_url,
    isPlatform,
  ]);

  return null;
}
