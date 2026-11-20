"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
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
  UtensilsCrossed,
} from "lucide-react";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=2400&q=80";

const KINETIC =
  "Kitchen boards · Guest menus · Tenant sites · Order flow · Platform audit · ";

const PURPOSE = [
  {
    title: "What Servora is",
    body: "Servora is a multi-tenant restaurant operations platform. One product runs many restaurants — each with its own menu, orders, staff, and public guest site — while you keep a single control plane.",
  },
  {
    title: "Why it exists",
    body: "Most kitchens juggle chat threads, paper tickets, and one-off websites. Servora replaces that scatter with live ops tools for the floor and a clean public face for guests, without mixing one restaurant’s data into another.",
  },
  {
    title: "Who it’s for",
    body: "Restaurant owners and kitchen staff who need day-to-day ops, and platform operators who provision tenants, pause orders, and audit changes across the network.",
  },
];

const FLOW = [
  {
    icon: Building2,
    title: "Provision a restaurant",
    body: "Create a tenant, assign an owner, and isolate their catalog and orders from day one.",
    accent: "from-[#FF6B4A]/25 to-transparent",
  },
  {
    icon: ChefHat,
    title: "Run the floor",
    body: "Live kitchen board, menu edits, customers, and staff roles — scoped to that restaurant only.",
    accent: "from-[#E8B84A]/25 to-transparent",
  },
  {
    icon: Store,
    title: "Publish the guest site",
    body: "Each restaurant gets a public page for menu, hours, and visit info under /restaurants/[slug].",
    accent: "from-[#2EC4B6]/25 to-transparent",
  },
  {
    icon: Shield,
    title: "Govern the network",
    body: "Pause orders, disable a tenant, reset owners, and keep an immutable audit trail.",
    accent: "from-[#7C5CFF]/20 to-transparent",
  },
];

function SparkField() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-[#FF6B4A]/35 blur-[90px]"
        animate={{ x: [0, 40, -20, 0], y: [0, 30, -10, 0], scale: [1, 1.15, 0.95, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute right-[-4rem] top-28 h-80 w-80 rounded-full bg-[#E8B84A]/30 blur-[100px]"
        animate={{ x: [0, -50, 20, 0], y: [0, -25, 35, 0], scale: [1, 0.9, 1.2, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute bottom-10 left-1/3 h-64 w-64 rounded-full bg-[#2EC4B6]/25 blur-[90px]"
        animate={{ x: [0, 60, -30, 0], y: [0, -40, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute left-1/2 top-1/3 h-40 w-40 -translate-x-1/2 rounded-full bg-[#7C5CFF]/20 blur-[70px]"
        animate={{ opacity: [0.35, 0.7, 0.35], scale: [0.9, 1.25, 0.9] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
      />
      {Array.from({ length: 18 }).map((_, i) => (
        <motion.span
          key={i}
          className="absolute h-1 w-1 rounded-full"
          style={{
            left: `${8 + ((i * 17) % 84)}%`,
            top: `${12 + ((i * 29) % 70)}%`,
            backgroundColor:
              i % 3 === 0 ? "#E8B84A" : i % 3 === 1 ? "#FF6B4A" : "#2EC4B6",
          }}
          animate={{
            opacity: [0.15, 0.95, 0.15],
            y: [0, -18 - (i % 5) * 4, 0],
            scale: [0.6, 1.4, 0.6],
          }}
          transition={{
            duration: 2.4 + (i % 5) * 0.35,
            repeat: Infinity,
            delay: i * 0.12,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  );
}

function KineticStrip() {
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-[#0A0C0B]">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FF6B4A]/15 via-[#E8B84A]/10 to-[#2EC4B6]/15" />
      <motion.div
        className="flex whitespace-nowrap py-3 font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.18em] text-white/70 uppercase sm:text-base"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
      >
        <span className="pr-8">{KINETIC.repeat(4)}</span>
        <span className="pr-8">{KINETIC.repeat(4)}</span>
      </motion.div>
    </div>
  );
}

function CursorGlow() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 120, damping: 22 });
  const springY = useSpring(y, { stiffness: 120, damping: 22 });
  const mask = useMotionTemplate`radial-gradient(420px circle at ${springX}px ${springY}px, rgba(232,184,74,0.16), transparent 55%)`;

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [x, y]);

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[5] hidden md:block"
      style={{ background: mask }}
    />
  );
}

export function ServoraHomePage() {
  const { scrollYProgress } = useScroll();
  const heroScale = useTransform(scrollYProgress, [0, 0.2], [1, 1.08]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0.35]);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#0A0C0B] text-[#F7F2EA]">
      {mounted ? <CursorGlow /> : null}

      <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <Link
          href="/"
          className="group relative font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-white sm:text-xl"
        >
          <span className="relative z-10">Servora</span>
          <motion.span
            aria-hidden
            className="absolute -inset-x-2 -inset-y-1 -z-0 rounded-md bg-gradient-to-r from-[#FF6B4A]/0 via-[#E8B84A]/25 to-[#2EC4B6]/0 opacity-0 transition group-hover:opacity-100"
          />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="#purpose"
            className="hidden text-sm text-white/65 transition hover:text-white sm:inline"
          >
            Purpose
          </a>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium text-white/90 backdrop-blur-sm transition hover:border-[#E8B84A]/50 hover:bg-white/10"
          >
            Console
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <section className="relative isolate min-h-[100svh] overflow-hidden">
        <motion.div
          className="absolute inset-0"
          style={{ scale: heroScale, opacity: heroOpacity }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGE}
            alt=""
            className="h-full w-full object-cover object-[center_35%]"
          />
        </motion.div>
        <div className="absolute inset-0 bg-[#0A0C0B]/55" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0C0B]/40 via-[#0A0C0B]/50 to-[#0A0C0B]" />
        <div className="absolute inset-0 bg-[linear-gradient(120deg,rgba(255,107,74,0.22)_0%,transparent_35%,rgba(46,196,182,0.18)_70%,rgba(232,184,74,0.2)_100%)] mix-blend-soft-light" />
        <SparkField />

        <div className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-28 text-center sm:px-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="mb-5 h-px w-16 bg-gradient-to-r from-transparent via-[#E8B84A] to-transparent sm:w-24"
          />

          <motion.p
            initial={{ opacity: 0, y: 28, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="font-[family-name:var(--font-display)] text-5xl font-bold tracking-tight sm:text-7xl md:text-8xl"
          >
            <span className="bg-gradient-to-br from-[#FFF7E8] via-[#E8B84A] to-[#FF6B4A] bg-clip-text text-transparent">
              Servora
            </span>
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.28 }}
            className="mt-5 max-w-2xl text-lg font-medium text-white/95 sm:text-2xl"
          >
            The operating system for restaurant networks
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.42 }}
            className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/72 sm:text-base"
          >
            Live kitchen boards, tenant-isolated menus, and guest-facing sites —
            for every restaurant you run, from one spark of control.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.58 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
          >
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] px-7 text-sm font-semibold text-[#0A0C0B] shadow-[0_12px_36px_rgba(232,184,74,0.28)] transition hover:brightness-110"
              >
                <LayoutDashboard className="h-4 w-4" />
                Sign in to console
              </Link>
            </motion.div>
            <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                href="/restaurants/foodies-lounge"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md border border-white/30 bg-[#0A0C0B]/50 px-7 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-[#2EC4B6]/55 hover:bg-[#0A0C0B]/70"
              >
                <Store className="h-4 w-4" />
                See a live restaurant
              </Link>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          aria-hidden
          className="absolute bottom-8 left-1/2 h-12 w-px -translate-x-1/2 bg-gradient-to-b from-[#E8B84A] via-[#FF6B4A]/60 to-transparent"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ delay: 1, duration: 0.9 }}
          style={{ originY: 0 }}
        />
      </section>

      <KineticStrip />

      <section id="purpose" className="relative px-6 py-20 sm:py-28">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_20%_0%,rgba(255,107,74,0.12),transparent_55%),radial-gradient(ellipse_50%_35%_at_90%_20%,rgba(46,196,182,0.1),transparent_50%)]"
        />
        <div className="relative mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <p className="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Built for service that never stands still
            </p>
            <p className="mt-4 text-sm leading-relaxed text-white/60 sm:text-base">
              Servora is not a single-restaurant website builder. It is the layer
              that keeps kitchens moving, guests informed, and operators in
              control — across as many restaurants as you grow.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-8 md:grid-cols-3 md:gap-6">
            {PURPOSE.map((item, i) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.1 }}
                className="relative border-t border-white/10 pt-6"
              >
                <div
                  aria-hidden
                  className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${
                    i === 0
                      ? "from-[#FF6B4A] to-transparent"
                      : i === 1
                        ? "from-[#E8B84A] to-transparent"
                        : "from-[#2EC4B6] to-transparent"
                  }`}
                />
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                  {item.title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/55">
                  {item.body}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="relative border-t border-white/10 px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <p className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
                How Servora works
              </p>
              <p className="mt-3 max-w-xl text-sm text-white/55 sm:text-base">
                From first restaurant to a full network — the same product,
                isolated tenants, one login for ops.
              </p>
            </div>
            <UtensilsCrossed className="hidden h-8 w-8 text-[#E8B84A]/70 sm:block" />
          </motion.div>

          <ol className="mt-12 space-y-0">
            {FLOW.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.li
                  key={step.title}
                  initial={{ opacity: 0, x: i % 2 === 0 ? -24 : 24 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.55, delay: i * 0.06 }}
                  className={`relative grid gap-4 border-b border-white/10 py-8 sm:grid-cols-[4rem_1fr] sm:gap-8 ${
                    i === FLOW.length - 1 ? "border-b-0" : ""
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-md bg-gradient-to-br ${step.accent} text-white ring-1 ring-white/10`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold tracking-widest text-white/35">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
                      {step.body}
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="relative px-6 pb-20 sm:pb-28">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-white/10 md:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative bg-gradient-to-br from-[#1A100C] via-[#121816] to-[#0A0C0B] p-8 sm:p-10"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#FF6B4A]/20 blur-3xl"
            />
            <p className="text-xs font-semibold tracking-[0.2em] text-[#FF6B4A] uppercase">
              For your team
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Ops console
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">
              Orders, kitchen board, menu, customers, and settings — signed in at{" "}
              <span className="text-white/80">/login</span>, scoped by restaurant
              membership. Platform admins land in the Servora control plane.
            </p>
            <Link
              href="/login"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#E8B84A] transition hover:text-[#FF6B4A]"
            >
              Open console
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="relative border-t border-white/10 bg-gradient-to-bl from-[#0D1A18] via-[#10141A] to-[#0A0C0B] p-8 sm:p-10 md:border-t-0 md:border-l"
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-[#2EC4B6]/20 blur-3xl"
            />
            <p className="text-xs font-semibold tracking-[0.2em] text-[#2EC4B6] uppercase">
              For your guests
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold text-white sm:text-3xl">
              Public restaurant sites
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">
              Each tenant publishes a guest site with menu, hours, location, and
              socials — pulled live from restaurant data, not a hardcoded
              brochure.
            </p>
            <Link
              href="/restaurants/foodies-lounge"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#2EC4B6] transition hover:text-[#E8B84A]"
            >
              Visit Foodie&apos;s Lounge
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-white/10 px-6 py-20 sm:py-24">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          animate={{
            background: [
              "radial-gradient(ellipse 50% 60% at 30% 50%, rgba(255,107,74,0.18), transparent 60%)",
              "radial-gradient(ellipse 50% 60% at 70% 50%, rgba(46,196,182,0.16), transparent 60%)",
              "radial-gradient(ellipse 50% 60% at 40% 40%, rgba(232,184,74,0.18), transparent 60%)",
              "radial-gradient(ellipse 50% 60% at 30% 50%, rgba(255,107,74,0.18), transparent 60%)",
            ],
          }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative mx-auto max-w-3xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-5xl"
          >
            One platform. Every service.
          </motion.p>
          <p className="mx-auto mt-4 max-w-md text-sm text-white/55 sm:text-base">
            Sign in to run your kitchen — or explore a live guest site powered by
            Servora.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex h-12 items-center gap-2 rounded-md bg-white px-7 text-sm font-semibold text-[#0A0C0B] transition hover:bg-[#F7F2EA]"
            >
              Staff &amp; platform login
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#purpose"
              className="inline-flex h-12 items-center rounded-md border border-white/25 px-7 text-sm font-semibold text-white/85 transition hover:border-white/45"
            >
              Read the purpose
            </a>
          </div>
        </div>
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
            <Link
              href="/restaurants/foodies-lounge"
              className="transition hover:text-[#2EC4B6]"
            >
              Demo restaurant
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
