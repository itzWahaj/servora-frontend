"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  BookOpen,
  Download,
  MapPin,
  Clock3,
  ShoppingBag,
  Sparkles,
  Users,
} from "lucide-react";
import { DropdownItem, Menu, MenuItem } from "@/components/ui/navbar-menu";
import { cn } from "@/lib/utils";
import { useTenantPublic } from "@/lib/tenant-public-context";
import { useCustomerCart } from "@/lib/customer-cart";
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

function isRemoteLogo(url: string) {
  return /^https?:\/\//i.test(url);
}

export function LandingNavbar({ className }: { className?: string }) {
  const { restaurant, links, basePath } = useTenantPublic();
  const { itemCount } = useCustomerCart();
  const [active, setActive] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const canOrder = restaurant.is_accepting_orders;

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

  return (
    <>
      <motion.div
        className={cn(
          "pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3 sm:px-4",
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
          className="pointer-events-auto w-full max-w-[min(100%,48rem)]"
          initial={{ scale: 0.96 }}
          animate={{
            scale: scrolled ? 0.97 : 1,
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
                ? "min-h-12 bg-white/98 px-4 py-1.5 shadow-[0_14px_40px_rgba(26,16,12,0.28)] sm:min-h-14 sm:px-5 sm:py-2"
                : "min-h-14 bg-white/95 px-4 py-2 shadow-[0_10px_36px_rgba(26,16,12,0.2)] sm:min-h-[3.75rem] sm:px-6 sm:py-2.5",
            )}
          >
            <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
              <div className="flex items-center justify-end gap-2 sm:gap-4">
                <MenuItem setActive={setActive} active={active} item="Explore">
                  <DropdownItem
                    href="#story"
                    title="Our Story"
                    description="Why we built this place"
                    icon={<BookOpen className="h-4 w-4" />}
                  />
                  <DropdownItem
                    href="#kitchen"
                    title="Kitchen Crew"
                    description="Faces behind the pass"
                    icon={<Users className="h-4 w-4" />}
                  />
                  <DropdownItem
                    href="#experience"
                    title="The Experience"
                    description="Fire, pour, and late service"
                    icon={<Sparkles className="h-4 w-4" />}
                  />
                </MenuItem>

                <NavTextButton
                  onClick={openMenu}
                  onMouseEnter={() => setActive(null)}
                >
                  Menu
                </NavTextButton>
                {canOrder ? (
                  <Link
                    href={`${basePath}/order`}
                    onMouseEnter={() => setActive(null)}
                    className="group relative inline-flex items-center gap-1.5 whitespace-nowrap px-1.5 py-1 text-sm font-medium leading-none text-[#2B1A15]/80 outline-none transition-colors hover:text-[#2B1A15]"
                  >
                    Order
                    {itemCount > 0 ? (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9A51C] px-1 text-[10px] font-bold text-[#1A100C]">
                        {itemCount > 99 ? "99+" : itemCount}
                      </span>
                    ) : (
                      <ShoppingBag className="h-3.5 w-3.5 opacity-50 transition group-hover:opacity-100" />
                    )}
                    <span className="absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-0 bg-[#D9A51C] transition-transform duration-300 ease-out group-hover:scale-x-100" />
                  </Link>
                ) : null}
              </div>

              <Link
                href={basePath}
                aria-label={`${restaurant.name} home`}
                className="group relative z-10 shrink-0 justify-self-center"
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

              <div className="flex items-center justify-start gap-2 sm:gap-4">
                <MenuItem setActive={setActive} active={active} item="Visit">
                  <DropdownItem
                    href="#hours"
                    title="Hours & Location"
                    description={links.address}
                    icon={<Clock3 className="h-4 w-4" />}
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

                {links.apkPath ? (
                  <MenuItem setActive={setActive} active={active} item="App">
                    <DropdownItem
                      href={links.apkPath}
                      title="Download Android APK"
                      description={
                        links.apkVersion
                          ? `v${links.apkVersion} · If Play Protect blocks it, tap Install anyway`
                          : "If Play Protect blocks it, tap Install anyway"
                      }
                      icon={<Download className="h-4 w-4" />}
                      download={
                        /\.apk(\?|$)/i.test(links.apkPath)
                          ? `${restaurant.slug}.apk`
                          : undefined
                      }
                    />
                  </MenuItem>
                ) : null}
              </div>
            </div>
          </Menu>
        </motion.div>
      </motion.div>

      <LandingMenuModal open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
