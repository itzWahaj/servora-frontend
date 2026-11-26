"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  BarChart3,
  Users,
  Settings,
  Bell,
  Volume2,
  VolumeX,
  Power,
  LogOut,
  MapPin,
  Building2,
  ScrollText,
  ClipboardList,
  Armchair,
  ConciergeBell,
  ChefHat,
  TicketPercent,
  Gift,
  Table2,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRestaurant } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  RESTAURANT_FACEBOOK_URL,
  RESTAURANT_INSTAGRAM_URL,
  RESTAURANT_MAPS_URL,
} from "@/lib/restaurant-links";
import { ServoraLogo } from "@/components/servora/ServoraLogo";
import { StyledSelect } from "@/components/ui/styled-select";
import { mediaUrl } from "@/lib/mediaUrl";
import { useUnsavedChanges } from "@/lib/unsaved-changes";

const SIDEBAR_FOLD_KEY = "ops-sidebar-folds-v1";

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M14 8h3V4.5A30 30 0 0 0 13.5 4C10.6 4 9 5.8 9 9.1V12H6v4h3v8h4v-8h3.2L17 12h-4V9.4c0-1.1.3-1.4 1-1.4Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" y="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BrandMark({
  name,
  logoUrl,
}: {
  name: string;
  logoUrl?: string;
}) {
  const letter = (name || "R").trim().charAt(0).toUpperCase() || "R";
  if (logoUrl) {
    return (
      <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-[#E9DED5] bg-[#FFFCF7] shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={mediaUrl(logoUrl)}
          alt={name || "Restaurant"}
          className="h-full w-full object-contain p-0.5"
        />
      </div>
    );
  }
  return (
    <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl border border-[#E9DED5] bg-[#3A2018] text-sm font-black text-[#D9A51C] shadow-sm">
      {letter}
    </div>
  );
}

type NavItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  badge: number | null;
  badgeColor: string;
};

type NavSection = {
  id: string;
  label: string;
  hint?: string;
  items: NavItem[];
  /** Keep open by default on first visit */
  defaultOpen?: boolean;
};

function itemIsActive(
  pathname: string,
  href: string,
  allHrefs: string[] = []
) {
  if (pathname === href) return true;
  if (href === "/dashboard" || href === "/platform") return false;
  if (!pathname.startsWith(`${href}/`)) return false;
  // Prefer a longer matching sibling (e.g. /analytics/audit over /analytics)
  const stolenBySibling = allHrefs.some(
    (other) =>
      other !== href &&
      other.length > href.length &&
      other.startsWith(`${href}/`) &&
      (pathname === other || pathname.startsWith(`${other}/`))
  );
  return !stolenBySibling;
}

function readStoredFolds(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SIDEBAR_FOLD_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function NavLinkItem({
  item,
  pathname,
  allHrefs,
}: {
  item: NavItem;
  pathname: string;
  allHrefs: string[];
}) {
  const { requestNavigate } = useUnsavedChanges();
  const isActive = itemIsActive(pathname, item.href, allHrefs);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      data-interactive
      onClick={(e) => {
        if (!requestNavigate(item.href)) e.preventDefault();
      }}
      className={cn(
        "group relative flex items-center justify-between rounded-xl border border-transparent border-l-4 px-3 py-2 text-sm font-medium transition-all duration-300 ease-out",
        isActive
          ? "border-[#E9DED5] border-l-[#D9A51C] bg-[#3A2018]/[0.08] text-[#3A2018] shadow-sm"
          : "border-l-transparent text-[#806D63] hover:translate-x-0.5 hover:bg-[#F5EDE4] hover:text-[#3A2018] hover:shadow-sm"
      )}
    >
      {isActive && (
        <motion.span
          layoutId="sidebar-active-glow"
          className="pointer-events-none absolute inset-0 rounded-xl bg-[#D9A51C]/10"
          transition={{ type: "spring", stiffness: 380, damping: 32 }}
        />
      )}
      <div className="relative z-10 flex items-center gap-3">
        <Icon
          className={cn(
            "h-4 w-4 transition-transform duration-300 ease-out group-hover:scale-125 group-hover:rotate-[-4deg]",
            isActive
              ? "text-[#3A2018]"
              : "text-[#806D63] group-hover:text-[#3A2018]"
          )}
        />
        <span className="transition-transform duration-300 group-hover:translate-x-0.5">
          {item.name}
        </span>
      </div>
      {item.badge ? (
        <span
          className={cn(
            "relative z-10 animate-pulse rounded-full px-2 py-0.5 text-xs",
            item.badgeColor
          )}
        >
          {item.badge}
        </span>
      ) : null}
    </Link>
  );
}

function FoldableNavSection({
  section,
  pathname,
  allHrefs,
  open,
  onToggle,
}: {
  section: NavSection;
  pathname: string;
  allHrefs: string[];
  open: boolean;
  onToggle: () => void;
}) {
  const sectionBadge = section.items.reduce(
    (sum, item) => sum + (item.badge || 0),
    0
  );
  const hasActiveChild = section.items.some((item) =>
    itemIsActive(pathname, item.href, allHrefs)
  );

  return (
    <div
      className={cn(
        "rounded-2xl border transition-colors",
        hasActiveChild || open
          ? "border-[#E9DED5] bg-[#FFFCF7]"
          : "border-transparent"
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left transition hover:bg-[#F5EDE4]/80"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-[10px] font-bold tracking-wider uppercase",
                hasActiveChild ? "text-[#3A2018]" : "text-[#806D63]"
              )}
            >
              {section.label}
            </span>
            {!open && sectionBadge > 0 ? (
              <span className="rounded-full bg-[#D9362B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {sectionBadge}
              </span>
            ) : null}
          </div>
          {section.hint ? (
            <p className="mt-0.5 truncate text-[10px] text-[#806D63]/90">
              {section.hint}
            </p>
          ) : null}
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-[#806D63] transition-transform duration-200",
            open ? "rotate-0" : "-rotate-90"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="space-y-1 px-1.5 pb-2">
              {section.items.map((item) => (
                <NavLinkItem
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  allHrefs={allHrefs}
                />
              ))}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { requestNavigate } = useUnsavedChanges();
  const router = useRouter();
  const {
    restaurant,
    toggleRestaurantOnline,
    orders,
    isSoundEnabled,
    toggleSound,
    user,
    logout,
    setActiveRestaurant,
  } = useRestaurant();

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const displayName = user?.name || user?.email || "Staff";
  const initials = displayName.slice(0, 2).toUpperCase();
  const roleLabel =
    user?.role === "platform_admin"
      ? "Platform"
      : user?.role === "owner"
        ? "Owner"
        : user?.role === "kitchen"
          ? "Kitchen"
          : user?.role === "waiter"
            ? "Waiter"
            : user?.role === "staff"
              ? "Staff"
              : "Admin";

  const isPlatform = Boolean(user?.isPlatformAdmin);
  const canManage =
    user?.role === "owner" || user?.role === "admin" || isPlatform;
  const kitchenOnly = user?.role === "kitchen" || user?.role === "staff";
  const waiterOnly = user?.role === "waiter";
  const restrictedStaff = kitchenOnly || waiterOnly;

  const pendingOrdersCount = orders.filter((o) => o.status === "pending").length;
  const kitchenOrdersCount = orders.filter((o) =>
    ["pending", "confirmed", "preparing", "ready"].includes(o.status)
  ).length;

  const platformSections: NavSection[] = [
    {
      id: "platform-control",
      label: "Platform",
      hint: "Tenants, access & audit",
      defaultOpen: true,
      items: [
        {
          name: "Ops Overview",
          href: "/platform",
          icon: LayoutDashboard,
          badge: null,
          badgeColor: "",
        },
        {
          name: "Restaurants",
          href: "/platform/restaurants",
          icon: Building2,
          badge: null,
          badgeColor: "",
        },
        {
          name: "Users",
          href: "/platform/users",
          icon: Users,
          badge: null,
          badgeColor: "",
        },
        {
          name: "Audit Log",
          href: "/platform/audit",
          icon: ScrollText,
          badge: null,
          badgeColor: "",
        },
      ],
    },
  ];

  const restaurantSections: NavSection[] = [
    {
      id: "floor-ops",
      label: "Service ops",
      hint: "Live floor, kitchen & tickets",
      defaultOpen: true,
      items: [
        ...(!waiterOnly && !kitchenOnly
          ? [
              {
                name: "Dashboard",
                href: "/dashboard",
                icon: LayoutDashboard,
                badge: null as number | null,
                badgeColor: "",
              },
            ]
          : []),
        ...(kitchenOnly || canManage
          ? [
              {
                name: "Kitchen",
                href: "/dashboard/kitchen",
                icon: ChefHat,
                badge: kitchenOrdersCount > 0 ? kitchenOrdersCount : null,
                badgeColor: "bg-[#D9362B] text-white font-bold",
              },
            ]
          : []),
        ...(waiterOnly || canManage
          ? [
              {
                name: "Waiter POS",
                href: "/dashboard/waiter",
                icon: ConciergeBell,
                badge: null as number | null,
                badgeColor: "",
              },
            ]
          : []),
        {
          name: "Live Orders",
          href: "/dashboard/orders",
          icon: ShoppingBag,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
          badgeColor: "bg-[#D9362B] text-white font-bold",
        },
      ],
    },
    {
      id: "catalog-guests",
      label: "Catalog",
      hint: "Menu, storefront & guests",
      defaultOpen: true,
      items: !restrictedStaff
        ? [
            {
              name: "Menu & Items",
              href: "/dashboard/menu",
              icon: UtensilsCrossed,
              badge: null,
              badgeColor: "",
            },
            {
              name: "Customers",
              href: "/dashboard/customers",
              icon: Users,
              badge: null,
              badgeColor: "",
            },
          ]
        : [],
    },
    {
      id: "insights",
      label: "Insights & audit",
      hint: "Sales, fees & order ledger",
      defaultOpen: false,
      items: !restrictedStaff
        ? [
            {
              name: "Analytics",
              href: "/dashboard/analytics",
              icon: BarChart3,
              badge: null,
              badgeColor: "",
            },
            {
              name: "Order audit",
              href: "/dashboard/analytics/audit",
              icon: Table2,
              badge: null,
              badgeColor: "",
            },
          ]
        : [],
    },
    {
      id: "offers",
      label: "Offers & loyalty",
      hint: "Vouchers, rewards & retention",
      defaultOpen: false,
      items: canManage
        ? [
            {
              name: "Vouchers",
              href: "/dashboard/vouchers",
              icon: TicketPercent,
              badge: null,
              badgeColor: "",
            },
            {
              name: "Rewards",
              href: "/dashboard/rewards",
              icon: Gift,
              badge: null,
              badgeColor: "",
            },
          ]
        : [],
    },
    {
      id: "house",
      label: "Settings & staff",
      hint: "Staff, seating & store config",
      defaultOpen: false,
      items: canManage
        ? [
            {
              name: "Staff",
              href: "/dashboard/staff",
              icon: ClipboardList,
              badge: null,
              badgeColor: "",
            },
            {
              name: "Tables",
              href: "/dashboard/tables",
              icon: Armchair,
              badge: null,
              badgeColor: "",
            },
            {
              name: "Settings",
              href: "/dashboard/settings",
              icon: Settings,
              badge: null,
              badgeColor: "",
            },
          ]
        : [],
    },
  ].filter((section) => section.items.length > 0);

  const sections = isPlatform ? platformSections : restaurantSections;

  const [folds, setFolds] = useState<Record<string, boolean>>({});
  const [foldsReady, setFoldsReady] = useState(false);
  const prevPathRef = React.useRef<string | null>(null);

  const allHrefs = useMemo(
    () => sections.flatMap((s) => s.items.map((i) => i.href)),
    [sections]
  );

  useEffect(() => {
    setFolds(readStoredFolds());
    setFoldsReady(true);
  }, []);

  useEffect(() => {
    if (!foldsReady) return;
    try {
      window.localStorage.setItem(SIDEBAR_FOLD_KEY, JSON.stringify(folds));
    } catch {
      /* ignore quota */
    }
  }, [folds, foldsReady]);

  // Open the section for the current route when the path changes —
  // but never force it open if the user collapses it while staying here.
  useEffect(() => {
    if (!foldsReady) return;
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    const activeSection = sections.find((section) =>
      section.items.some((item) =>
        itemIsActive(pathname, item.href, allHrefs)
      )
    );
    if (!activeSection) return;

    setFolds((prev) => {
      if (prev[activeSection.id] === true) return prev;
      return { ...prev, [activeSection.id]: true };
    });
  }, [pathname, foldsReady, sections, allHrefs]);

  const openById = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const section of sections) {
      const stored = folds[section.id];
      if (typeof stored === "boolean") {
        map[section.id] = stored;
      } else {
        map[section.id] = section.defaultOpen !== false;
      }
    }
    return map;
  }, [sections, folds]);

  const toggleSection = (id: string) => {
    setFolds((prev) => {
      const currentlyOpen =
        typeof prev[id] === "boolean"
          ? prev[id]
          : (sections.find((s) => s.id === id)?.defaultOpen !== false);
      return { ...prev, [id]: !currentlyOpen };
    });
  };

  const brandTitle = isPlatform
    ? "Servora"
    : restaurant.name || "Restaurant";
  const brandSubtitle = isPlatform ? "Platform control" : "Ops & Kitchen Hub";

  return (
    <aside className="sticky top-0 z-40 flex h-screen w-64 select-none flex-col border-r border-[#E9DED5] bg-white shadow-[4px_0_24px_rgba(58,32,24,0.04)]">
      <div className="shrink-0 border-b border-[#E9DED5] p-5">
        <Link
          href={isPlatform ? "/platform" : "/dashboard"}
          className="group flex items-center gap-3"
          onClick={(e) => {
            const href = isPlatform ? "/platform" : "/dashboard";
            if (!requestNavigate(href)) e.preventDefault();
          }}
        >
          {isPlatform ? (
            <ServoraLogo size={40} />
          ) : (
            <BrandMark name={brandTitle} logoUrl={restaurant.logo_url} />
          )}
          <div>
            <h1 className="text-base leading-tight font-bold tracking-tight text-[#3A2018]">
              {brandTitle}
            </h1>
            <p className="text-xs font-medium text-[#806D63]">{brandSubtitle}</p>
          </div>
        </Link>
      </div>

      {!isPlatform ? (
        <div className="shrink-0 border-b border-[#E9DED5] px-4 py-3">
          {(user?.memberships?.length || 0) > 1 ? (
            <label className="mb-2 block text-[10px] font-semibold tracking-wider text-[#806D63] uppercase">
              Active restaurant
              <StyledSelect
                className="mt-1"
                buttonClassName="min-w-0 px-2.5 py-2 text-xs"
                value={String(user?.activeRestaurantId ?? "")}
                onChange={(v) => {
                  const id = Number(v);
                  if (id) void setActiveRestaurant(id);
                }}
                options={(user?.memberships || []).map((m) => ({
                  value: String(m.restaurant_id),
                  label: m.name,
                }))}
                aria-label="Active restaurant"
              />
            </label>
          ) : null}
          <div className="flex items-center justify-between rounded-xl border border-[#E9DED5] bg-[#F5EDE4] p-2.5">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "relative flex h-2.5 w-2.5",
                  restaurant.is_active ? "" : "opacity-40"
                )}
              >
                {restaurant.is_active && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4D8A35] opacity-75"></span>
                )}
                <span
                  className={cn(
                    "relative inline-flex h-2.5 w-2.5 rounded-full",
                    restaurant.is_active ? "bg-[#4D8A35]" : "bg-[#D9362B]"
                  )}
                ></span>
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-[#2B1A15]">
                  {restaurant.is_active ? "Online & Open" : "Orders Paused"}
                </span>
                <span className="text-[10px] text-[#806D63]">
                  {restaurant.is_active
                    ? `${kitchenOrdersCount} in kitchen`
                    : "Store closed"}
                </span>
              </div>
            </div>
            {canManage ? (
              <button
                onClick={toggleRestaurantOnline}
                title={
                  restaurant.is_active
                    ? "Click to Pause Orders"
                    : "Click to Open Store"
                }
                className={cn(
                  "dashboard-btn rounded-lg border p-1.5 text-xs font-medium",
                  restaurant.is_active
                    ? "border-[#E9DED5] bg-white text-[#806D63] hover:bg-[#F5EDE4]"
                    : "border-[#4D8A35] bg-[#4D8A35] font-bold text-white hover:bg-[#5A9A40]"
                )}
              >
                <Power className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Scrollable nav — brand/footer stay pinned */}
      <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">
        <div className="space-y-2">
          {sections.map((section) => (
            <FoldableNavSection
              key={section.id}
              section={section}
              pathname={pathname}
              allHrefs={allHrefs}
              open={openById[section.id] ?? true}
              onToggle={() => toggleSection(section.id)}
            />
          ))}
        </div>

        {!isPlatform ? (
          <div className="mt-5 space-y-1.5 border-t border-[#E9DED5] pt-4">
            <div className="mb-1 px-3 text-[10px] font-semibold tracking-wider text-[#806D63] uppercase">
              Brand
            </div>
            <div className="flex items-center justify-between gap-1 rounded-xl border border-[#E9DED5] bg-white p-1.5">
              <a
                href={
                  restaurant.facebook_url ||
                  restaurant.website ||
                  RESTAURANT_FACEBOOK_URL
                }
                target="_blank"
                rel="noopener noreferrer"
                title="Facebook"
                aria-label="Facebook"
                className="dashboard-btn flex h-9 flex-1 items-center justify-center rounded-lg text-[#3A2018] transition hover:bg-[#F5EDE4] hover:text-[#D9A51C]"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <span className="h-4 w-px shrink-0 bg-[#E9DED5]" aria-hidden />
              <a
                href={restaurant.instagram_url || RESTAURANT_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram"
                aria-label="Instagram"
                className="dashboard-btn flex h-9 flex-1 items-center justify-center rounded-lg text-[#3A2018] transition hover:bg-[#F5EDE4] hover:text-[#D9A51C]"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <span className="h-4 w-px shrink-0 bg-[#E9DED5]" aria-hidden />
              <a
                href={restaurant.maps_url || RESTAURANT_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Google Maps"
                aria-label="Google Maps"
                className="dashboard-btn flex h-9 flex-1 items-center justify-center rounded-lg text-[#3A2018] transition hover:bg-[#F5EDE4] hover:text-[#D9A51C]"
              >
                <MapPin className="h-4 w-4" />
              </a>
            </div>
          </div>
        ) : null}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-[#E9DED5] p-3">
        {!isPlatform ? (
          <div className="flex items-center justify-between px-2 py-1">
            <span className="flex items-center gap-1.5 text-xs text-[#806D63]">
              <Bell className="h-3.5 w-3.5 text-[#806D63]" />
              Audio Chime
            </span>
            <button
              onClick={toggleSound}
              className={cn(
                "dashboard-btn rounded-lg border p-1.5",
                isSoundEnabled
                  ? "border-[#E9DED5] bg-[#F5EDE4] text-[#D9A51C]"
                  : "border-[#E9DED5] bg-white text-[#806D63]"
              )}
              title={isSoundEnabled ? "Mute kitchen bell" : "Enable kitchen bell"}
            >
              {isSoundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ) : null}

        <div className="flex items-center justify-between rounded-xl border border-[#E9DED5] bg-[#F5EDE4] p-2.5">
          <div className="flex min-w-0 items-center gap-2.5 truncate">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3A2018] text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 truncate">
              <p className="truncate text-xs font-semibold text-[#2B1A15]">
                {displayName}
              </p>
              <p className="text-[10px] text-[#806D63]">{roleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="dashboard-btn shrink-0 rounded-lg p-1.5 text-xs text-[#806D63] hover:bg-white hover:text-[#D9362B]"
            title="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
