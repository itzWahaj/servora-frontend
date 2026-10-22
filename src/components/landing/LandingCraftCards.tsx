"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import React, { useEffect, useRef, useState } from "react";

type Card = {
  title: string;
  description: string;
  image: string;
  className: string;
  config: {
    y: number;
    rotate: number;
    zIndex: number;
  };
};

const cards: Card[] = [
  {
    title: "Loaded Fries",
    description:
      "From Plain to Pizza Fries and Pulled Chicken — the lounge's most ordered sides, fresh from the fryer.",
    image:
      "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=800&auto=format&fit=crop&q=80",
    className: "bg-[#D9A51C] [&_h2]:text-[#1A100C] [&_p]:text-[#1A100C]/85",
    config: { y: -20, rotate: -15, zIndex: 2 },
  },
  {
    title: "Paratha Rolls",
    description:
      "Chicken, Crunchy, Kabab, and Malai Spin Rolls — flaky wraps that put Foodie's Lounge on the map in Faisalabad.",
    image:
      "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800&auto=format&fit=crop&q=80",
    className: "bg-[#E9DED5] [&_h2]:text-[#2B1A15] [&_p]:text-[#5C463C]",
    config: { y: 20, rotate: 8, zIndex: 3 },
  },
  {
    title: "Pizza Board",
    description:
      "Tikka, Fajita, Stuffed Crust, The Royal, and Double Pack — oven-hot pies with lounge specials.",
    image:
      "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&auto=format&fit=crop&q=80",
    className: "bg-[#3A2018] [&_h2]:text-white [&_p]:text-white/85",
    config: { y: -80, rotate: -5, zIndex: 4 },
  },
  {
    title: "Burgers & Wings",
    description:
      "Zinger, Tower, Double Decker, Peri Wings, and Honey Wings — crispy heat for share tables.",
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&auto=format&fit=crop&q=80",
    className: "bg-[#806D63] [&_h2]:text-white [&_p]:text-white/85",
    config: { y: 20, rotate: 12, zIndex: 5 },
  },
  {
    title: "Live Kitchen",
    description:
      "Orders hit the kitchen console in real time — staff pause, prep, and plate from the same board guests order from.",
    image:
      "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&auto=format&fit=crop&q=80",
    className: "bg-[#1A100C] [&_h2]:text-white [&_p]:text-white/85",
    config: { y: 20, rotate: -5, zIndex: 6 },
  },
];

export function LandingCraftCards() {
  const [active, setActive] = useState<Card | null>(null);
  const [spacing, setSpacing] = useState(180);
  const ref = useRef<HTMLDivElement>(null);
  const spring = { type: "spring" as const, visualDuration: 0.6, bounce: 0.25 };
  const activeScale = 1.15;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setActive(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setSpacing(mq.matches ? 180 : Math.round(180 * 0.39));
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const middle = (cards.length - 1) / 2;
  const isAny = () => Boolean(active?.title);
  const isCurrent = (card: Card) => active?.title === card.title;

  return (
    <section className="overflow-hidden bg-[#FFFCF7] py-24">
      <div className="mx-auto mb-10 max-w-3xl px-6 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15] sm:text-5xl">
          How the lounge runs
        </h2>
        <p className="mt-3 text-sm text-[#5C463C] sm:text-base">
          Tap a card — favorites from the Faisalabad kitchen and the app that
          keeps service moving.
        </p>
      </div>
      <div className="relative flex h-[520px] w-full items-center justify-center overflow-hidden">
        <motion.div
          ref={ref}
          onClick={() => setActive(null)}
          className="relative mx-auto flex h-120 w-full max-w-5xl items-center justify-center [--height:300px] [--width:220px] lg:[--height:400px] lg:[--width:300px]"
        >
          {cards.map((card, index) => {
            const offsetX = (index - middle) * spacing;
            return (
              <motion.div key={card.title}>
                <motion.button
                  initial={{ x: 0, scale: 0 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActive(card);
                  }}
                  animate={{
                    y: isCurrent(card) ? 0 : isAny() ? 400 : card.config.y,
                    x: isCurrent(card) ? 0 : isAny() ? offsetX * 0.4 : offsetX,
                    rotate: isCurrent(card)
                      ? 0
                      : isAny()
                        ? 0.2 * card.config.rotate
                        : card.config.rotate,
                    scale: isCurrent(card) ? activeScale : isAny() ? 0.7 : 1,
                  }}
                  whileHover={{
                    scale: isCurrent(card)
                      ? activeScale
                      : isAny()
                        ? 0.7
                        : 1.05,
                  }}
                  transition={spring}
                  style={{
                    width: `var(--width)`,
                    height: `var(--height)`,
                    marginLeft: `calc(var(--width) / -2)`,
                    marginTop: `calc(var(--height) / -2)`,
                    zIndex: isCurrent(card) ? 50 : card.config.zIndex,
                  }}
                  className={cn(
                    "absolute top-1/2 left-1/2 flex cursor-pointer flex-col items-start justify-between overflow-hidden rounded-2xl p-2 md:p-4",
                    card.className,
                  )}
                >
                  <div className="relative h-36 w-full overflow-hidden rounded-xl md:h-48">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={card.image}
                      alt={card.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                  </div>
                  <div className="mt-4 w-full text-left">
                    <motion.h2
                      layoutId={card.title + "title"}
                      className="max-w-[11rem] text-left text-base font-bold md:max-w-48 md:text-3xl"
                    >
                      {card.title}
                    </motion.h2>
                    <AnimatePresence mode="popLayout">
                      {active?.title === card.title && (
                        <motion.p
                          layoutId={card.title + "description"}
                          initial={{ opacity: 0, x: 20, y: 20, height: 0 }}
                          animate={{ opacity: 1, x: 0, y: 0, height: "auto" }}
                          exit={{ opacity: 0, x: 40, y: 40 }}
                          transition={spring}
                          className="mt-3 max-w-[14rem] text-left text-sm leading-relaxed md:text-base"
                        >
                          {card.description}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
