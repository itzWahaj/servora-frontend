"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  BookOpen,
  ChevronDown,
  MapPin,
  Clock3,
  Gift,
  ShoppingBag,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { DropdownItem, Menu, MenuItem } from "@/components/ui/navbar-menu";
import { cn } from "@/lib/utils";
import { useTenantPublic } from "@/lib/tenant-public-context";
import type { FulfillmentPrefs } from "@/lib/fulfillment-prefs";
import type { CustomerProfile } from "@/lib/customer-order-api";
import { LandingMenuModal } from "./LandingMenuModal";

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

function NavTextButton({
  children,
  onClick,
  onMouseEnter,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  onMouseEnter?: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className="group relative cursor-pointer whitespace-nowrap bg-transparent px-1.5 py-1 text-sm font-medium leading-none text-[#2B1A15]/80 outline-none"
    >
      <span className="transition-colors duration-200 group-hover:text-[#2B1A15]">
        {children}
      </span>
      <span className="absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-0 bg-[#D9A51C] transition-transform duration-300 ease-out group-hover:scale-x-100" />
    </motion.button>
  );
}

function NavTextLink({
  href,
  children,
  onMouseEnter,
  showDot,
  transitionTypes,
  active,
}: {
  href: string;
  children: React.ReactNode;
  onMouseEnter?: () => void;
  showDot?: boolean;
  transitionTypes?: string[];
  active?: boolean;
}) {
  return (
    <motion.div
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className="relative"
    >
      <Link
        href={href}
        transitionTypes={transitionTypes}
        onMouseEnter={onMouseEnter}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative cursor-pointer whitespace-nowrap bg-transparent px-1.5 py-1 text-sm font-medium leading-none outline-none",
          active ? "text-[#2B1A15]" : "text-[#2B1A15]/80"
        )}
      >
        <span className="transition-colors duration-200 group-hover:text-[#2B1A15]">
          {children}
        </span>
        <span
          className={cn(
            "absolute inset-x-1 -bottom-0.5 h-px origin-left bg-[#D9A51C] transition-transform duration-300 ease-out",
            active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
          )}
        />
      </Link>
      {showDot ? (
        <span
          aria-hidden
          className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-[#E85D04]"
        />
      ) : null}
    </motion.div>
  );
}

function isRemoteLogo(url: string) {
  return /^https?:\/\//i.test(url);
}

function fulfillmentSummary(prefs: FulfillmentPrefs, restaurantName: string) {
  if (prefs.orderType === "pickup") {
    return prefs.address_line_1 || restaurantName;
  }
  return (
    [prefs.address_line_1, prefs.address_line_2, prefs.city]
      .filter(Boolean)
      .join(", ") || prefs.city
  );
}

type LandingNavbarProps = {
  className?: string;
  fulfillment?: FulfillmentPrefs | null;
  customer?: CustomerProfile | null;
  onEditFulfillment?: () => void;
  onOpenAuth?: () => void;
  onOpenProfile?: () => void;
};

export function LandingNavbar({
  className,
  fulfillment = null,
  customer = null,
  onEditFulfillment,
  onOpenAuth,
  onOpenProfile,
}: LandingNavbarProps) {
  const { restaurant, links, basePath } = useTenantPublic();
  const pathname = usePathname() || "";
  const onAppPage = pathname.startsWith(`${basePath}/app`);
  const [active, setActive] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 40);
  });

  const openMenu = () => {
    setActive(null);
    setMenuOpen(true);
  };

  useEffect(() => {
    const onOpen = () => openMenu();
    window.addEventListener("open-landing-menu", onOpen);
    return () => window.removeEventListener("open-landing-menu", onOpen);
  }, []);

  const addressLabel = fulfillment
    ? fulfillment.orderType === "delivery"
      ? "Delivery to"
      : "Pickup at"
    : "Set location";
  const addressDetail = fulfillment
    ? fulfillmentSummary(fulfillment, restaurant.name)
    : "Choose pickup or delivery";

  return (
    <>
      <motion.div
        className={cn(
          "pointer-events-none fixed inset-x-0 z-50 flex justify-center px-2 sm:px-4",
          className,
        )}
        initial={{ opacity: 0, y: -16 }}
        animate={{
          opacity: 1,
          y: 0,
          top: scrolled ? 10 : 20,
        }}
        transition={
          active
            ? { duration: 0 }
            : { type: "spring", stiffness: 320, damping: 28 }
        }
      >
        <motion.div
          className="pointer-events-auto w-full max-w-[min(100%,72rem)]"
          initial={{ scale: 0.96 }}
          animate={{
            scale: scrolled ? 0.985 : 1,
          }}
          transition={
            active
              ? { duration: 0 }
              : { type: "spring", stiffness: 320, damping: 28 }
          }
        >
          <Menu
            setActive={setActive}
            className={cn(
              "transition-[padding,box-shadow,background-color,min-height] duration-300 ease-out",
              scrolled
                ? "min-h-12 bg-white/98 px-3 py-1.5 shadow-[0_14px_40px_rgba(26,16,12,0.28)] sm:min-h-[3.25rem] sm:px-4 sm:py-1.5"
                : "min-h-14 bg-white/95 px-3 py-2 shadow-[0_10px_36px_rgba(26,16,12,0.2)] sm:min-h-14 sm:px-5 sm:py-2",
            )}
          >
            <div className="flex w-full items-center gap-2 sm:gap-3">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3 md:gap-4">
                <Link
                  href={basePath}
                  aria-label={`${restaurant.name} home`}
                  className="group relative z-10 shrink-0"
                  onMouseEnter={() => setActive(null)}
                >
                  <motion.span
                    whileHover={{ scale: 1.06, rotate: -2 }}
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 380, damping: 22 }}
                    className={cn(
                      "relative box-border flex items-center justify-center overflow-hidden rounded-full border-2 border-[#D9A51C] bg-white p-0.5 shadow-[0_4px_12px_rgba(26,16,12,0.12)] transition-[height,width] duration-300 ease-out",
                      scrolled
                        ? "h-8 w-8 sm:h-9 sm:w-9"
                        : "h-9 w-9 sm:h-10 sm:w-10",
                    )}
                  >
                    <span className="pointer-events-none absolute inset-0 rounded-full transition duration-300 group-hover:bg-[#D9A51C]/10" />
                    {isRemoteLogo(links.logoUrl) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={links.logoUrl}
                        alt={restaurant.name}
                        className="relative h-full w-full object-contain"
                      />
                    ) : (
                      <Image
                        src={links.logoUrl}
                        alt={restaurant.name}
                        width={44}
                        height={44}
                        priority
                        className="relative h-full w-full object-contain"
                      />
                    )}
                  </motion.span>
                </Link>

                <div className="hidden h-5 w-px shrink-0 bg-[#E9DED5] md:block" />

                <div className="md:hidden">
                  <NavTextButton
                    onClick={openMenu}
                    onMouseEnter={() => setActive(null)}
                  >
                    Menu
                  </NavTextButton>
                </div>

                <div className="hidden items-center gap-3 md:flex md:gap-4">
                  <MenuItem setActive={setActive} active={active} item="Explore">
                    <DropdownItem
                      href={`${basePath}#story`}
                      title="Our Story"
                      description="Why we built this place"
                      icon={<BookOpen className="h-4 w-4" />}
                      onNavigate={() => setActive(null)}
                    />
                    <DropdownItem
                      href={`${basePath}#kitchen`}
                      title="Kitchen Crew"
                      description="Faces behind the pass"
                      icon={<Users className="h-4 w-4" />}
                      onNavigate={() => setActive(null)}
                    />
                    <DropdownItem
                      href={`${basePath}#experience`}
                      title="The Experience"
                      description="Fire, pour, and late service"
                      icon={<Sparkles className="h-4 w-4" />}
                      onNavigate={() => setActive(null)}
                    />
                  </MenuItem>

                  <NavTextButton
                    onClick={openMenu}
                    onMouseEnter={() => setActive(null)}
                  >
                    Menu
                  </NavTextButton>

                  <MenuItem setActive={setActive} active={active} item="Visit">
                    <DropdownItem
                      href={`${basePath}#hours`}
                      title="Hours & Location"
                      description={links.address}
                      icon={<Clock3 className="h-4 w-4" />}
                      onNavigate={() => setActive(null)}
                    />
                    {links.mapsUrl ? (
                      <DropdownItem
                        href={links.mapsUrl}
                        title="Google Maps"
                        description="Get directions"
                        icon={<MapPin className="h-4 w-4" />}
                        external
                      />
                    ) : null}
                    {(links.facebookUrl || links.instagramUrl) && (
                      <div className="mx-2 my-1 border-t border-[#E9DED5]" />
                    )}
                    {links.facebookUrl ? (
                      <DropdownItem
                        href={links.facebookUrl}
                        title="Facebook"
                        description="News, specials, and photos"
                        icon={<FacebookIcon className="h-4 w-4" />}
                        external
                      />
                    ) : null}
                    {links.instagramUrl ? (
                      <DropdownItem
                        href={links.instagramUrl}
                        title="Instagram"
                        description="Plates from the pass"
                        icon={<InstagramIcon className="h-4 w-4" />}
                        external
                      />
                    ) : null}
                  </MenuItem>

                  <NavTextLink
                    href={`${basePath}/app`}
                    onMouseEnter={() => setActive(null)}
                    showDot={Boolean(links.apkPath) && !onAppPage}
                    transitionTypes={onAppPage ? ["nav-fade"] : ["nav-forward"]}
                    active={onAppPage}
                  >
                    App
                  </NavTextLink>
                </div>
              </div>

              <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActive(null);
                    onEditFulfillment?.();
                  }}
                  onMouseEnter={() => setActive(null)}
                  className="flex h-9 max-w-[9rem] items-center gap-1.5 rounded-full border border-[#E9DED5] bg-[#FFFCF7] px-2.5 text-left transition hover:border-[#D9A51C]/55 sm:h-10 sm:max-w-[13rem] sm:px-3 md:max-w-[15rem]"
                >
                  <MapPin className="hidden h-3.5 w-3.5 shrink-0 text-[#D9A51C] sm:block" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-0.5 text-[10px] font-semibold leading-none text-[#806D63]">
                      {addressLabel}
                      <ChevronDown className="h-3 w-3 shrink-0" />
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] leading-tight font-semibold text-[#2B1A15] sm:text-xs">
                      {addressDetail}
                    </span>
                  </span>
                </button>

                {customer ? (
                  <nav
                    aria-label="Account"
                    onMouseEnter={() => setActive(null)}
                    className="flex items-center gap-0.5 rounded-full border border-[#E9DED5] bg-[#FFFCF7] p-0.5 sm:p-1"
                  >
                    <Link
                      href={`${basePath}/rewards`}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold text-[#3A2018] transition hover:bg-white sm:gap-1.5 sm:px-2.5 sm:text-xs"
                    >
                      <Gift className="h-3.5 w-3.5 text-[#D9A51C]" />
                      <span className="hidden md:inline">Rewards</span>
                      {(customer.loyalty_points ?? 0) > 0 ? (
                        <span className="rounded-full bg-[#D9A51C]/25 px-1.5 py-0.5 text-[10px] font-bold">
                          {customer.loyalty_points}
                        </span>
                      ) : null}
                    </Link>
                    <Link
                      href={`${basePath}/orders`}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold text-[#3A2018] transition hover:bg-white sm:gap-1.5 sm:px-2.5 sm:text-xs"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span className="hidden md:inline">Orders</span>
                    </Link>
                    <button
                      type="button"
                      title={customer.full_name || customer.email}
                      onClick={() => onOpenProfile?.()}
                      className="inline-flex max-w-[7rem] items-center gap-1 rounded-full bg-[#2B1A15] px-2 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#3A2018] sm:max-w-[9rem] sm:gap-1.5 sm:px-2.5 sm:text-xs"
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
                    onClick={() => {
                      setActive(null);
                      onOpenAuth?.();
                    }}
                    onMouseEnter={() => setActive(null)}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#2B1A15] px-3 text-[11px] font-semibold whitespace-nowrap text-white transition hover:bg-[#3A2018] sm:h-10 sm:px-4 sm:text-xs"
                  >
                    <span className="sm:hidden">Sign in</span>
                    <span className="hidden sm:inline">Sign in / Create account</span>
                  </button>
                )}
              </div>
            </div>
          </Menu>
        </motion.div>
      </motion.div>

      <LandingMenuModal open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
