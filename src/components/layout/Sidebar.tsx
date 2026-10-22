"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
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
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRestaurant } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  RESTAURANT_FACEBOOK_URL,
  RESTAURANT_INSTAGRAM_URL,
  RESTAURANT_MAPS_URL,
} from "@/lib/restaurant-links";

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
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    restaurant,
    toggleRestaurantOnline,
    orders,
    isSoundEnabled,
    toggleSound,
    user,
    logout,
  } = useRestaurant();

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const displayName = user?.name || user?.email || "Staff";
  const initials = displayName.slice(0, 2).toUpperCase();
  const roleLabel =
    user?.role === "kitchen"
      ? "Kitchen"
      : user?.role === "staff"
        ? "Staff"
        : "Admin";

  const pendingOrdersCount = orders.filter((o) => o.status === "pending").length;
  const cookingOrdersCount = orders.filter((o) => o.status === "preparing").length;

  const navLinks = [
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      badge: null,
    },
    {
      name: "Live Orders",
      href: "/dashboard/orders",
      icon: ShoppingBag,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : null,
      badgeColor: "bg-[#D9362B] text-white font-bold",
    },
    {
      name: "Menu & Items",
      href: "/dashboard/menu",
      icon: UtensilsCrossed,
      badge: null,
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: BarChart3,
      badge: null,
    },
    {
      name: "Customers",
      href: "/dashboard/customers",
      icon: Users,
      badge: null,
    },
    {
      name: "Settings",
      href: "/dashboard/settings",
      icon: Settings,
      badge: null,
    },
  ];

  return (
    <aside className="sticky top-0 z-40 flex h-screen w-64 select-none flex-col border-r border-[#E9DED5] bg-white shadow-[4px_0_24px_rgba(58,32,24,0.04)]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[#E9DED5] p-5">
        <Link href="/dashboard" className="group flex items-center gap-3">
          <div className="relative h-11 w-11 overflow-hidden rounded-xl border border-[#E9DED5] bg-[#FFFCF7] shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:border-[#D9A51C]/50">
            <Image
              src="/logo.jpg"
              alt="The Foodie's Lounge"
              fill
              sizes="44px"
              className="object-contain p-0.5"
            />
          </div>
          <div>
            <h1 className="text-base leading-tight font-bold tracking-tight text-[#3A2018]">
              {restaurant.name}
            </h1>
            <p className="text-xs font-medium text-[#806D63]">Ops & Kitchen Hub</p>
          </div>
        </Link>
      </div>

      {/* Online Status Toggle Pill */}
      <div className="px-4 py-3 border-b border-[#E9DED5]">
        <div className="p-2.5 rounded-xl bg-[#F5EDE4] border border-[#E9DED5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "relative flex h-2.5 w-2.5",
                restaurant.is_active ? "" : "opacity-40"
              )}
            >
              {restaurant.is_active && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#4D8A35] opacity-75"></span>
              )}
              <span
                className={cn(
                  "relative inline-flex rounded-full h-2.5 w-2.5",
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
                  ? `${cookingOrdersCount} cooking now`
                  : "Store closed"}
              </span>
            </div>
          </div>
          <button
            onClick={toggleRestaurantOnline}
            title={restaurant.is_active ? "Click to Pause Orders" : "Click to Open Store"}
            className={cn(
              "dashboard-btn rounded-lg border p-1.5 text-xs font-medium",
              restaurant.is_active
                ? "border-[#E9DED5] bg-white text-[#806D63] hover:bg-[#F5EDE4]"
                : "border-[#4D8A35] bg-[#4D8A35] font-bold text-white hover:bg-[#5A9A40]",
            )}
          >
            <Power className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Navigation — no scrollbar; content sized to fit the column */}
      <nav className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 py-3">
        <div className="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-[#806D63] uppercase">
          Operations
        </div>
        <div className="space-y-1">
        {navLinks.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group relative flex items-center justify-between rounded-xl border border-transparent border-l-4 px-3 py-2 text-sm font-medium transition-all duration-200",
                isActive
                  ? "border-[#E9DED5] border-l-[#D9A51C] bg-[#3A2018]/[0.08] text-[#3A2018] shadow-sm"
                  : "border-l-transparent text-[#806D63] hover:bg-[#F5EDE4] hover:text-[#3A2018]",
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
                    "h-4 w-4 transition-transform duration-200 group-hover:scale-110",
                    isActive
                      ? "text-[#3A2018]"
                      : "text-[#806D63] group-hover:text-[#3A2018]",
                  )}
                />
                <span>{item.name}</span>
              </div>
              {item.badge && (
                <span
                  className={cn(
                    "relative z-10 animate-pulse rounded-full px-2 py-0.5 text-xs",
                    item.badgeColor,
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        </div>

        {/* Brand links — single submenu row */}
        <div className="mt-auto space-y-1.5 pt-4">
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
      </nav>

      {/* Footer controls: Sound alert toggle, user info */}
      <div className="p-3 border-t border-[#E9DED5] space-y-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs text-[#806D63] flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5 text-[#806D63]" />
            Audio Chime
          </span>
          <button
            onClick={toggleSound}
            className={cn(
              "dashboard-btn rounded-lg border p-1.5",
              isSoundEnabled
                ? "border-[#E9DED5] bg-[#F5EDE4] text-[#D9A51C]"
                : "border-[#E9DED5] bg-white text-[#806D63]",
            )}
            title={isSoundEnabled ? "Mute kitchen bell" : "Enable kitchen bell"}
          >
            {isSoundEnabled ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* User Card */}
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
