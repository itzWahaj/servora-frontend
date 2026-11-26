"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type Tone = "spark" | "ember";

const PHRASES_SPARK = [
  "Kitchen boards",
  "Online menus",
  "Restaurant pages",
  "Live orders",
  "Group oversight",
];

const PHRASES_EMBER = [
  "Menus",
  "Hours",
  "Locations",
  "Restaurant pages",
  "Kitchens",
];

function Dot({ tone }: { tone: Tone }) {
  return (
    <span
      aria-hidden
      className={cn(
        "mx-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full sm:mx-1.5 sm:h-2 sm:w-2",
        tone === "spark"
          ? "bg-gradient-to-br from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] shadow-[0_0_10px_rgba(232,184,74,0.55)]"
          : "bg-gradient-to-br from-[#F0A202] to-[#E85D04] shadow-[0_0_10px_rgba(232,93,4,0.45)]",
      )}
    />
  );
}

function Phrase({
  text,
  index,
  tone,
}: {
  text: string;
  index: number;
  tone: Tone;
}) {
  const accents =
    tone === "spark"
      ? [
          "from-[#FFF7E8] via-[#E8B84A] to-[#FF6B4A]",
          "from-[#FFE8E0] via-[#FF6B4A] to-[#E8B84A]",
          "from-[#E8FFF8] via-[#2EC4B6] to-[#E8B84A]",
        ]
      : [
          "from-[#FFF3D6] via-[#F0A202] to-[#E85D04]",
          "from-[#FFE8D6] via-[#E85D04] to-[#F0A202]",
          "from-[#FBF6EE] via-[#F0A202] to-[#C97816]",
        ];

  return (
    <span className="inline-flex items-center">
      <span
        className={cn(
          "bg-gradient-to-r bg-clip-text font-[family-name:var(--font-display)] text-[0.95rem] font-bold tracking-[0.14em] text-transparent uppercase sm:text-lg sm:tracking-[0.18em]",
          accents[index % accents.length],
        )}
      >
        {text}
      </span>
      <Dot tone={tone} />
    </span>
  );
}

export function KineticMarquee({
  tone = "spark",
  className,
}: {
  tone?: Tone;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const phrases = tone === "spark" ? PHRASES_SPARK : PHRASES_EMBER;
  const row = (
    <>
      {Array.from({ length: 4 }).map((_, loop) =>
        phrases.map((text, i) => (
          <Phrase
            key={`${loop}-${text}`}
            text={text}
            index={i + loop}
            tone={tone}
          />
        )),
      )}
    </>
  );

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        tone === "spark"
          ? "border-y border-white/10 bg-[#080A09]"
          : "rounded-xl border border-[#3A2E24]/80 bg-[#1A1612]",
        className,
      )}
    >
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0",
          tone === "spark"
            ? "bg-[linear-gradient(90deg,rgba(255,107,74,0.14),rgba(232,184,74,0.08),rgba(46,196,182,0.14))]"
            : "bg-[linear-gradient(90deg,rgba(232,93,4,0.12),rgba(240,162,2,0.08),rgba(232,93,4,0.1))]",
        )}
      />
      {/* Edge fades */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r to-transparent sm:w-24",
          tone === "spark" ? "from-[#080A09]" : "from-[#1A1612]",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l to-transparent sm:w-24",
          tone === "spark" ? "from-[#080A09]" : "from-[#1A1612]",
        )}
      />

      <motion.div
        className="relative flex w-max items-center gap-0 whitespace-nowrap py-4 sm:py-5"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={
          reduce
            ? undefined
            : { duration: tone === "spark" ? 28 : 34, repeat: Infinity, ease: "linear" }
        }
      >
        <span className="inline-flex items-center pr-2">{row}</span>
        <span className="inline-flex items-center pr-2" aria-hidden>
          {row}
        </span>
      </motion.div>
    </div>
  );
}
