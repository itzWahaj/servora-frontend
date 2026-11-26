"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

const panelTransition = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
  mass: 0.7,
};

export const MenuItem = ({
  setActive,
  active,
  item,
  children,
}: {
  setActive: (item: string) => void;
  active: string | null;
  item: string;
  children?: React.ReactNode;
}) => {
  const isActive = active === item;

  return (
    <div
      onMouseEnter={() => setActive(item)}
      onFocus={() => setActive(item)}
      className="relative flex items-center"
    >
      <button
        type="button"
        onClick={() => setActive(item)}
        className={cn(
          "group relative cursor-pointer whitespace-nowrap bg-transparent px-1.5 py-1 text-sm font-medium leading-none outline-none",
          isActive ? "text-[#2B1A15]" : "text-[#2B1A15]/80",
        )}
      >
        <span className="transition-colors duration-200 group-hover:text-[#2B1A15]">
          {item}
        </span>
        <span
          className={cn(
            "absolute inset-x-1 -bottom-0.5 h-px origin-left bg-[#D9A51C] transition-transform duration-300 ease-out",
            isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
          )}
        />
      </button>

      <AnimatePresence>
        {isActive ? (
          <motion.div
            key={item}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={panelTransition}
            className="absolute top-full left-1/2 z-[60] w-[min(calc(100vw-1.5rem),18rem)] -translate-x-1/2 pt-3"
          >
            {/* Invisible bridge so the cursor can move into the panel without closing */}
            <div className="overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-[0_22px_50px_rgba(26,16,12,0.22)]">
              <div className="border-b border-[#E9DED5] bg-[#F5EDE4]/70 px-4 py-2.5">
                <p className="text-[10px] font-semibold tracking-[0.18em] text-[#806D63] uppercase">
                  {item}
                </p>
              </div>
              <div className="flex flex-col gap-0.5 p-2">{children}</div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

export const Menu = ({
  setActive,
  children,
  className,
}: {
  setActive: (item: string | null) => void;
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <nav
      onMouseLeave={() => setActive(null)}
      className={cn(
        "relative flex w-full items-center overflow-visible rounded-full border border-white/45 bg-white/95 backdrop-blur-md",
        className,
      )}
    >
      {children}
    </nav>
  );
};

export const DropdownItem = ({
  href,
  title,
  description,
  icon,
  external,
  download,
  onNavigate,
}: {
  href: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  external?: boolean;
  download?: string | boolean;
  onNavigate?: () => void;
}) => {
  const className =
    "group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#F5EDE4]";
  const body = (
    <>
      {icon ? (
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5EDE4] text-[#3A2018] transition duration-300 group-hover:scale-105 group-hover:bg-white group-hover:text-[#D9A51C] group-hover:shadow-sm">
          {icon}
        </span>
      ) : null}
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-[#2B1A15] transition-colors group-hover:text-[#1A100C]">
          {title}
        </span>
        {description ? (
          <span className="mt-0.5 block text-xs leading-snug text-[#806D63]">
            {description}
          </span>
        ) : null}
      </span>
    </>
  );

  if (external || download) {
    return (
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        {...(download
          ? { download: typeof download === "string" ? download : true }
          : {})}
        className={className}
        onClick={onNavigate}
      >
        {body}
      </a>
    );
  }

  return (
    <Link
      href={href}
      transitionTypes={["nav-back"]}
      className={className}
      onClick={onNavigate}
      scroll={false}
    >
      {body}
    </Link>
  );
};

/** @deprecated Prefer DropdownItem for designed panels */
export const HoveredLink = ({
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement>) => {
  return (
    <a
      {...rest}
      className="rounded-lg px-3 py-2 text-sm text-[#5C463C] transition-colors hover:bg-[#F5EDE4] hover:text-[#2B1A15]"
    >
      {children}
    </a>
  );
};

export const ProductItem = ({
  title,
  description,
  href,
  src,
}: {
  title: string;
  description: string;
  href: string;
  src: string;
}) => {
  return (
    <a
      href={href}
      className="flex flex-col gap-2 rounded-lg p-1 transition hover:bg-[#F5EDE4]/70 md:flex-row md:gap-3"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={140}
        height={70}
        alt={title}
        className="h-20 w-full shrink-0 rounded-md bg-[#F5EDE4] object-cover shadow-md md:h-[70px] md:w-[140px]"
      />
      <div className="min-w-0">
        <h4 className="mb-0.5 text-sm font-bold text-[#2B1A15] md:mb-1 md:text-base">
          {title}
        </h4>
        <p className="text-xs text-[#5C463C] md:max-w-[11rem] md:text-sm">
          {description}
        </p>
      </div>
    </a>
  );
};
