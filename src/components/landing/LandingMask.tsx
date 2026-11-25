"use client";

import { motion, useReducedMotion } from "motion/react";
import { MaskContainer } from "@/components/ui/svg-mask-effect";
import { useTenantPublic } from "@/lib/tenant-public-context";

const EASE = [0.16, 1, 0.3, 1] as const;

function staggerWords(text: string) {
  return text.split(/(\s+)/).filter((t) => t.length > 0);
}

function RevealQuote({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const words = staggerWords(text);

  if (reduce) {
    return (
      <p className="mx-auto max-w-3xl px-6 text-center text-2xl font-bold text-[#2B1A15] sm:text-4xl">
        {text}
      </p>
    );
  }

  return (
    <p className="mx-auto max-w-3xl px-6 text-center text-2xl font-bold text-[#2B1A15] sm:text-4xl">
      {words.map((word, i) =>
        /^\s+$/.test(word) ? (
          <span key={i}>{word}</span>
        ) : (
          <motion.span
            key={i}
            className="inline-block"
            initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{
              duration: 0.7,
              delay: 0.04 + i * 0.028,
              ease: EASE,
            }}
          >
            {word}
          </motion.span>
        )
      )}
    </p>
  );
}

export function LandingMask() {
  const { restaurant } = useTenantPublic();

  return (
    <section id="story" className="relative">
      <MaskContainer
        className="h-[70vh] rounded-none"
        revealText={
          <RevealQuote text="Built for people who taste first and talk later — a lounge where the room softens and the plate takes center stage." />
        }
      >
        <span className="text-white dark:text-black">
          Move through to uncover what{" "}
          <span className="text-[#D9A51C]">{restaurant.name}</span> is really
          about.
        </span>
      </MaskContainer>
    </section>
  );
}
