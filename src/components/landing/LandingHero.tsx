"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { ChevronDown } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";

const EASE = [0.16, 1, 0.3, 1] as const;

function heroCtaClass(primary?: boolean) {
  return primary
    ? "group relative inline-flex h-12 w-full max-w-xs items-center justify-center overflow-hidden rounded-full bg-[#D9A51C] px-7 text-sm font-semibold text-[#1A100C] shadow-[0_10px_32px_rgba(0,0,0,0.4)] sm:w-auto sm:max-w-none sm:px-8"
    : "group relative inline-flex h-12 w-full max-w-xs items-center justify-center overflow-hidden rounded-full border border-white/50 bg-[#1A100C]/45 px-7 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-md sm:w-auto sm:max-w-none sm:px-8";
}

function HeroCtaInner({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
      />
      <span className="relative z-10 transition-transform duration-300 ease-out group-hover:-translate-y-px">
        {children}
      </span>
    </>
  );
}

function HeroCta({
  href,
  onClick,
  primary,
  children,
}: {
  href: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  primary?: boolean;
  children: React.ReactNode;
}) {
  const className = heroCtaClass(primary);
  const isRoute = href.startsWith("/") && !onClick;
  if (isRoute) {
    return (
      <Link href={href} data-interactive className={className}>
        <HeroCtaInner>{children}</HeroCtaInner>
      </Link>
    );
  }
  return (
    <a
      href={href}
      onClick={onClick}
      data-interactive
      className={className}
    >
      <HeroCtaInner>{children}</HeroCtaInner>
    </a>
  );
}

export function LandingHero() {
  const { restaurant, links, basePath } = useTenantPublic();
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const canOrder = restaurant.is_accepting_orders;
  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 500], [0, reduce ? 0 : 90]);
  const contentFade = useTransform(scrollY, [0, 320], [1, reduce ? 1 : 0.35]);
  const contentY = useTransform(scrollY, [0, 320], [0, reduce ? 0 : 40]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden">
      {/* Atmosphere plate */}
      <motion.div className="absolute inset-0" style={{ y: parallaxY }}>
        <motion.div
          className="absolute inset-0 will-change-transform"
          initial={reduce ? false : { scale: 1.12, opacity: 0.85 }}
          animate={
            reduce
              ? { scale: 1, opacity: 1 }
              : {
                  scale: [1.12, 1.04, 1.07],
                  opacity: 1,
                }
          }
          transition={
            reduce
              ? { duration: 0.01 }
              : {
                  scale: {
                    duration: 18,
                    times: [0, 0.2, 1],
                    ease: EASE,
                    repeat: Infinity,
                    repeatType: "mirror",
                  },
                  opacity: { duration: 1.1, ease: EASE },
                }
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={links.coverUrl}
            alt={`${restaurant.name} dining atmosphere`}
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
      </motion.div>

      {/* Depth grades */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A100C]/70 via-[#1A100C]/42 to-[#1A100C]/88" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_55%_at_50%_45%,rgba(26,16,12,0.55)_0%,rgba(26,16,12,0.22)_52%,rgba(26,16,12,0.62)_100%)]" />

      {/* Warm light sweep — once on load */}
      {!reduce ? (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0, x: "-35%" }}
          animate={{ opacity: [0, 0.55, 0], x: ["-35%", "10%", "55%"] }}
          transition={{ duration: 2.4, delay: 0.2, ease: EASE }}
          style={{
            background:
              "linear-gradient(105deg, transparent 35%, rgba(217,165,28,0.18) 48%, transparent 62%)",
          }}
        />
      ) : null}

      {/* Soft film grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <motion.div
        className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-28 pt-32 text-center sm:px-8"
        style={{ opacity: contentFade, y: contentY }}
      >
        <div className="max-w-3xl px-2 sm:px-6">
          {/* Gold hairline that draws in */}
          <motion.div
            aria-hidden
            className="mx-auto mb-6 h-px w-16 origin-center bg-gradient-to-r from-transparent via-[#D9A51C] to-transparent sm:mb-8 sm:w-24"
            initial={reduce ? false : { scaleX: 0, opacity: 0 }}
            animate={
              ready
                ? { scaleX: 1, opacity: 1 }
                : { scaleX: 0, opacity: 0 }
            }
            transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
          />

          <motion.p
            initial={
              reduce
                ? false
                : { opacity: 0, y: 28, filter: "blur(8px)" }
            }
            animate={
              ready
                ? { opacity: 1, y: 0, filter: "blur(0px)" }
                : undefined
            }
            transition={{ duration: 0.85, delay: 0.2, ease: EASE }}
            className="mb-3 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.02] tracking-tight text-white [text-shadow:0_4px_32px_rgba(0,0,0,0.78)] sm:mb-4 sm:text-6xl md:text-7xl lg:text-8xl"
          >
            {restaurant.name}
          </motion.p>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.7, delay: 0.42, ease: EASE }}
            className="text-base font-medium text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.65)] sm:text-xl md:text-2xl"
          >
            {links.tagline}
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.65, delay: 0.58, ease: EASE }}
            className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/92 [text-shadow:0_2px_14px_rgba(0,0,0,0.55)] sm:text-base"
          >
            {links.description}
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={ready ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.6, delay: 0.74, ease: EASE }}
            className="mt-9 flex w-full flex-col items-center gap-3 sm:mt-11 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4"
          >
            {canOrder ? (
              <HeroCta href={`${basePath}/menu`} primary>
                Order online
              </HeroCta>
            ) : null}
            <HeroCta
              href="#menu"
              primary={!canOrder}
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-landing-menu"));
              }}
            >
              See the menu
            </HeroCta>
            <HeroCta href="#hours">Plan a visit</HeroCta>
          </motion.div>
        </div>
      </motion.div>

      {/* Scroll cue */}
      <motion.a
        href="#menu"
        aria-label="Scroll to gallery"
        className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-white/70"
        initial={reduce ? false : { opacity: 0, y: -8 }}
        animate={ready ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 1.15, duration: 0.6, ease: EASE }}
        onClick={(e) => {
          e.preventDefault();
          document
            .getElementById("menu")
            ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        }}
      >
        <span className="text-[10px] font-semibold tracking-[0.22em] uppercase">
          Scroll
        </span>
        <motion.span
          animate={reduce ? undefined : { y: [0, 6, 0] }}
          transition={
            reduce
              ? undefined
              : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </motion.a>
    </section>
  );
}
