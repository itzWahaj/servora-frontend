"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowRight,
  Building2,
  ChefHat,
  LayoutDashboard,
  Shield,
  Store,
} from "lucide-react";
import {
  Magnetic,
  Reveal,
  SERVORA_EASE,
  SparkCursor,
  StaggerLetters,
} from "@/components/servora/servora-motion";
import { ServoraLogo } from "@/components/servora/ServoraLogo";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=2400&q=80";

const NAV = [
  { href: "#purpose", label: "Purpose" },
  { href: "#flow", label: "How it works" },
  { href: "#surfaces", label: "Surfaces" },
  { href: "/explore", label: "Restaurants" },
];

const PURPOSE = [
  {
    title: "What Servora is",
    body: "A multi-tenant restaurant operations platform. One product runs many restaurants — each with its own menu, orders, staff, and public guest site — under a single control plane.",
    tint: "#FF6B4A",
  },
  {
    title: "Why it exists",
    body: "Kitchens should not live in chat threads and one-off websites. Servora gives the floor live tools and guests a clean public face, without mixing one restaurant’s data into another.",
    tint: "#E8B84A",
  },
  {
    title: "Who it’s for",
    body: "Owners and kitchen staff running day-to-day service, plus platform operators who provision tenants, pause orders, and audit the network.",
    tint: "#2EC4B6",
  },
];

const FLOW = [
  {
    icon: Building2,
    title: "Provision a restaurant",
    body: "Create a tenant, assign an owner, isolate catalog and orders from day one.",
  },
  {
    icon: ChefHat,
    title: "Run the floor",
    body: "Kitchen board, menu, customers, and staff roles — scoped to that restaurant only.",
  },
  {
    icon: Store,
    title: "Publish the guest site",
    body: "Public menu, hours, and visit info live at /{slug} — for example /foodies-lounge.",
  },
  {
    icon: Shield,
    title: "Govern the network",
    body: "Pause orders, disable a tenant, reset owners, keep an immutable audit trail.",
  },
];

const BOARD_ROWS = [
  { table: "12", dish: "Tower Burger", status: "Preparing", tone: "#E8B84A" },
  { table: "07", dish: "Tikka Pizza", status: "Ready", tone: "#2EC4B6" },
  { table: "03", dish: "Peri Wings", status: "Queued", tone: "#FF6B4A" },
];

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  return (
    <motion.div
      aria-hidden
      className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6]"
      style={{ scaleX }}
    />
  );
}

function SparkField({ reduced }: { reduced?: boolean }) {
  if (reduced) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#FF6B4A]/35 blur-[90px]"
        animate={{ x: [0, 40, -20, 0], y: [0, 30, -10, 0], scale: [1, 1.12, 0.96, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[-4rem] top-28 h-80 w-80 rounded-full bg-[#E8B84A]/28 blur-[100px]"
        animate={{ x: [0, -50, 20, 0], y: [0, -25, 35, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-10 left-1/3 h-64 w-64 rounded-full bg-[#2EC4B6]/22 blur-[90px]"
        animate={{ x: [0, 55, -28, 0], y: [0, -36, 18, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      {Array.from({ length: 22 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-1 w-1 rounded-full"
          style={{
            left: `${6 + ((i * 19) % 88)}%`,
            top: `${10 + ((i * 27) % 72)}%`,
            backgroundColor:
              i % 3 === 0 ? "#E8B84A" : i % 3 === 1 ? "#FF6B4A" : "#2EC4B6",
          }}
          animate={{
            opacity: [0.12, 0.95, 0.12],
            y: [0, -16 - (i % 4) * 5, 0],
            scale: [0.55, 1.35, 0.55],
          }}
          transition={{
            duration: 2.2 + (i % 5) * 0.35,
            repeat: Infinity,
            delay: i * 0.1,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

function KineticStrip({ reduced }: { reduced?: boolean }) {
  const line =
    "Kitchen boards · Guest menus · Tenant sites · Order flow · Platform audit · ";
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-[#0A0C0B]">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FF6B4A]/12 via-[#E8B84A]/08 to-[#2EC4B6]/12" />
      <motion.div
        className="flex whitespace-nowrap py-3.5 font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.16em] text-white/65 uppercase sm:text-base"
        animate={reduced ? undefined : { x: ["0%", "-50%"] }}
        transition={
          reduced
            ? undefined
            : { duration: 26, repeat: Infinity, ease: "linear" }
        }
      >
        <span className="pr-8">{line.repeat(4)}</span>
        <span className="pr-8" aria-hidden>
          {line.repeat(4)}
        </span>
      </motion.div>
    </div>
  );
}

function ConsoleMock() {
  return (
    <Reveal className="relative mx-auto mt-14 max-w-3xl" delay={0.1}>
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 280, damping: 22 }}
        className="overflow-hidden rounded-2xl border border-white/12 bg-[#101214]/90 shadow-[0_40px_100px_rgba(0,0,0,0.45)] backdrop-blur-md"
      >
        <div className="flex items-center gap-2 border-b border-white/8 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF6B4A]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#E8B84A]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#2EC4B6]/80" />
          <span className="ml-3 text-xs text-white/40">Kitchen board · live</span>
        </div>
        <ul className="divide-y divide-white/6">
          {BOARD_ROWS.map((row, i) => (
            <motion.li
              key={row.dish}
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 + i * 0.12, duration: 0.5 }}
              className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="font-mono text-xs text-white/35">T{row.table}</span>
                <span className="truncate text-sm font-medium text-white/90">
                  {row.dish}
                </span>
              </div>
              <motion.span
                className="shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  color: row.tone,
                  backgroundColor: `${row.tone}22`,
                }}
                animate={{ opacity: [0.7, 1, 0.7] }}
                transition={{
                  duration: 2.2 + i * 0.3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                {row.status}
              </motion.span>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </Reveal>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  const className =
    "group relative px-1 py-1 text-sm text-white/60 transition hover:text-white";
  const underline = (
    <span className="absolute inset-x-1 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-[#FF6B4A] to-[#E8B84A] transition-transform duration-300 ease-out group-hover:scale-x-100" />
  );
  if (href.startsWith("/")) {
    return (
      <Link href={href} className={className}>
        {label}
        {underline}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {label}
      {underline}
    </a>
  );
}

export function ServoraHomePage() {
  const reduce = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const heroScale = useTransform(scrollYProgress, [0, 0.22], [1, 1.1]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.28], [1, 0.25]);
  const [navSolid, setNavSolid] = useState(false);

  useEffect(() => {
    return scrollY.on("change", (v) => setNavSolid(v > 48));
  }, [scrollY]);

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0A0C0B] text-[#F7F2EA]">
      <ScrollProgress />
      {!reduce ? <SparkCursor /> : null}

      <motion.header
        className="fixed inset-x-0 top-0 z-50 px-4 pt-3 sm:px-6"
        initial={false}
        animate={{
          paddingTop: navSolid ? 8 : 14,
        }}
        transition={{ duration: 0.35, ease: SERVORA_EASE }}
      >
        <motion.div
          layout
          className={`mx-auto flex max-w-5xl items-center justify-between rounded-xl px-4 py-2.5 transition-[background-color,box-shadow,border-color] duration-300 sm:px-5 ${
            navSolid
              ? "border border-white/10 bg-[#0A0C0B]/85 shadow-[0_16px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              : "border border-transparent bg-transparent"
          }`}
        >
          <Link href="/" className="transition hover:opacity-90">
            <ServoraLogo size={34} withWordmark priority />
          </Link>
          <nav className="hidden items-center gap-5 md:flex">
            {NAV.map((item) => (
              <NavLink key={item.href} {...item} />
            ))}
          </nav>
          <Magnetic strength={12}>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/5 px-3.5 py-2 text-sm font-medium text-white/90 transition hover:border-[#E8B84A]/55 hover:bg-white/10"
            >
              Console
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Magnetic>
        </motion.div>
      </motion.header>

      {/* Hero */}
      <section className="relative isolate min-h-[100svh] overflow-hidden">
        <motion.div
          className="absolute inset-0"
          style={
            reduce
              ? undefined
              : { scale: heroScale, opacity: heroOpacity }
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGE}
            alt=""
            className="h-full w-full object-cover object-[center_35%]"
          />
        </motion.div>
        <div className="absolute inset-0 bg-[#0A0C0B]/55" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0C0B]/35 via-[#0A0C0B]/55 to-[#0A0C0B]" />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,107,74,0.24)_0%,transparent_38%,rgba(46,196,182,0.18)_72%,rgba(232,184,74,0.2)_100%)] mix-blend-soft-light" />
        <SparkField reduced={!!reduce} />

        <div className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-28 text-center sm:px-8">
          <motion.div
            initial={{ opacity: 0, scaleX: 0.4 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ duration: 0.8, ease: SERVORA_EASE }}
            className="mb-5 h-px w-20 origin-center bg-gradient-to-r from-transparent via-[#E8B84A] to-transparent sm:w-28"
          />

          <p className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight sm:text-7xl md:text-8xl">
            <span className="bg-gradient-to-br from-[#FFF7E8] via-[#E8B84A] to-[#FF6B4A] bg-clip-text text-transparent">
              {reduce ? (
                "Servora"
              ) : (
                <StaggerLetters text="Servora" />
              )}
            </span>
          </p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.45, ease: SERVORA_EASE }}
            className="mt-5 max-w-2xl text-lg font-medium text-white/95 sm:text-2xl"
          >
            The operating system for restaurant networks
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.58, ease: SERVORA_EASE }}
            className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base"
          >
            Live kitchen boards, tenant-isolated menus, and guest-facing sites —
            for every restaurant you run, from one spark of control.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.72 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
          >
            <Magnetic>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] px-7 text-sm font-semibold text-[#0A0C0B] shadow-[0_12px_36px_rgba(232,184,74,0.28)] transition hover:brightness-110"
              >
                <LayoutDashboard className="h-4 w-4" />
                Sign in to console
              </Link>
            </Magnetic>
            <Magnetic>
              <Link
                href="/explore"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/30 bg-[#0A0C0B]/50 px-7 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#2EC4B6]/55 hover:bg-[#0A0C0B]/75"
              >
                <Store className="h-4 w-4" />
                Explore restaurants
              </Link>
            </Magnetic>
          </motion.div>
        </div>

        <motion.a
          href="#purpose"
          aria-label="Scroll to purpose"
          className="absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-white/40 transition hover:text-[#E8B84A]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.1 }}
        >
          <motion.span
            className="h-10 w-px bg-gradient-to-b from-[#E8B84A] to-transparent"
            animate={reduce ? undefined : { scaleY: [0.6, 1, 0.6] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            style={{ originY: 0 }}
          />
        </motion.a>
      </section>

      <KineticStrip reduced={!!reduce} />

      {/* Purpose */}
      <section id="purpose" className="relative scroll-mt-24 px-6 py-20 sm:py-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_40%_at_15%_0%,rgba(255,107,74,0.12),transparent_55%),radial-gradient(ellipse_45%_35%_at_90%_15%,rgba(46,196,182,0.1),transparent_50%)]"
        />
        <div className="relative mx-auto max-w-5xl">
          <Reveal className="max-w-2xl">
            <p className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Built for service that never stands still
            </p>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-white/58 sm:text-base">
              Servora is not a single-restaurant website builder. It is the layer
              that keeps kitchens moving, guests informed, and operators in
              control — across as many restaurants as you grow.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {PURPOSE.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.08}>
                <motion.article
                  whileHover={{ y: -6 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                  className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-white/20 hover:bg-white/[0.05]"
                >
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-[2px] opacity-80 transition group-hover:opacity-100"
                    style={{
                      background: `linear-gradient(90deg, ${item.tint}, transparent)`,
                    }}
                  />
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-white/55">
                    {item.body}
                  </p>
                </motion.article>
              </Reveal>
            ))}
          </div>

          <ConsoleMock />
        </div>
      </section>

      {/* Flow */}
      <section
        id="flow"
        className="relative scroll-mt-24 border-t border-white/10 px-6 py-20 sm:py-28"
      >
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
              How Servora works
            </p>
            <p className="mt-3 max-w-xl text-sm text-white/55 sm:text-base">
              From first restaurant to a full network — same product, isolated
              tenants, one login for ops.
            </p>
          </Reveal>

          <ol className="relative mt-12">
            <div
              aria-hidden
              className="absolute top-0 bottom-0 left-[1.35rem] hidden w-px bg-gradient-to-b from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] opacity-40 sm:block"
            />
            {FLOW.map((step, i) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.title} delay={i * 0.06} y={36}>
                  <li className="relative grid gap-4 py-7 sm:grid-cols-[3.5rem_1fr] sm:gap-8">
                    <motion.div
                      whileHover={{ scale: 1.08, rotate: -4 }}
                      className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-[#121416] text-white shadow-[0_0_24px_rgba(232,184,74,0.12)]"
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>
                    <div>
                      <p className="font-mono text-[11px] text-white/30">
                        {String(i + 1).padStart(2, "0")}
                      </p>
                      <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
                        {step.body}
                      </p>
                    </div>
                  </li>
                </Reveal>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Surfaces */}
      <section id="surfaces" className="relative scroll-mt-24 px-6 pb-20 sm:pb-28">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-white/10 md:grid-cols-2">
          <Reveal>
            <motion.div
              whileHover={{ backgroundColor: "rgba(255,107,74,0.06)" }}
              className="relative h-full bg-gradient-to-br from-[#1A100C] via-[#121816] to-[#0A0C0B] p-8 sm:p-10"
            >
              <p className="text-sm font-medium text-[#FF6B4A]">For your team</p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Ops console
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/55">
                Orders, kitchen board, menu, customers, and settings — signed in
                at /login, scoped by restaurant membership. Platform admins land
                in the Servora control plane.
              </p>
              <Magnetic className="mt-8 inline-flex">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#E8B84A] transition hover:text-[#FF6B4A]"
                >
                  Open console
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Magnetic>
            </motion.div>
          </Reveal>

          <Reveal delay={0.08}>
            <motion.div
              whileHover={{ backgroundColor: "rgba(46,196,182,0.06)" }}
              className="relative h-full border-t border-white/10 bg-gradient-to-bl from-[#0D1A18] via-[#10141A] to-[#0A0C0B] p-8 sm:p-10 md:border-t-0 md:border-l"
            >
              <p className="text-sm font-medium text-[#2EC4B6]">For your guests</p>
              <h2 className="mt-2 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
                Public restaurant sites
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/55">
                Each tenant publishes a guest site with menu, hours, location,
                and socials — pulled live from restaurant data at a short path
                like /foodies-lounge.
              </p>
              <Magnetic className="mt-8 inline-flex">
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#2EC4B6] transition hover:text-[#E8B84A]"
                >
                  Browse all restaurants
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Magnetic>
            </motion.div>
          </Reveal>
        </div>
      </section>

      {/* Closing */}
      <section className="relative overflow-hidden border-t border-white/10 px-6 py-20 sm:py-24">
        {!reduce ? (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            animate={{
              background: [
                "radial-gradient(ellipse 50% 60% at 28% 50%, rgba(255,107,74,0.16), transparent 60%)",
                "radial-gradient(ellipse 50% 60% at 72% 48%, rgba(46,196,182,0.14), transparent 60%)",
                "radial-gradient(ellipse 50% 60% at 42% 42%, rgba(232,184,74,0.16), transparent 60%)",
                "radial-gradient(ellipse 50% 60% at 28% 50%, rgba(255,107,74,0.16), transparent 60%)",
              ],
            }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          />
        ) : null}
        <Reveal className="relative mx-auto max-w-3xl text-center">
          <p className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-5xl">
            One platform. Every service.
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm text-white/55 sm:text-base">
            Sign in to run your kitchen — or explore a live guest site powered by
            Servora.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Magnetic>
              <Link
                href="/login"
                className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-7 text-sm font-semibold text-[#0A0C0B] transition hover:bg-[#F7F2EA]"
              >
                Staff &amp; platform login
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Magnetic>
            <Magnetic>
              <a
                href="#purpose"
                className="inline-flex h-12 items-center rounded-md border border-white/25 px-7 text-sm font-semibold text-white/85 transition hover:border-white/45"
              >
                Read the purpose
              </a>
            </Magnetic>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-center text-xs text-white/40 sm:flex-row sm:text-left">
          <p>
            © 2026 Servora · Restaurant operations platform
          </p>
          <div className="flex gap-5">
            <Link href="/login" className="transition hover:text-[#E8B84A]">
              Console
            </Link>
            <Link href="/explore" className="transition hover:text-[#2EC4B6]">
              Explore
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
