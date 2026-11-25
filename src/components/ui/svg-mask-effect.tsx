"use client";
import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export const MaskContainer = ({
  children,
  revealText,
  revealSize = 600,
  className,
}: {
  children?: string | React.ReactNode;
  revealText?: string | React.ReactNode;
  size?: number;
  revealSize?: number;
  className?: string;
}) => {
  const reduce = useReducedMotion();
  const [isInside, setIsInside] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateMousePosition = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setMousePosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    const onEnter = (e: MouseEvent) => {
      setIsInside(true);
      updateMousePosition(e);
    };

    const onLeave = () => {
      setIsInside(false);
    };

    el.addEventListener("mousemove", updateMousePosition);
    el.addEventListener("mouseenter", onEnter);
    el.addEventListener("mouseleave", onLeave);

    return () => {
      el.removeEventListener("mousemove", updateMousePosition);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const maskSize = reduce ? revealSize : isInside ? revealSize : 0;

  return (
    <div
      ref={containerRef}
      data-own-cursor=""
      className={cn(
        "relative h-screen overflow-hidden bg-[#FFFCF7]",
        className
      )}
    >
      {/* Base quote stays visible outside the spotlight */}
      <div className="relative z-0 flex h-full w-full items-center justify-center">
        {revealText}
      </div>

      {/* Dark layer only shows inside the circular mask — not the whole section */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 flex h-full w-full items-center justify-center bg-[#1A100C] text-6xl [mask-image:url(/mask.svg)] [mask-repeat:no-repeat] [mask-size:40px]"
        animate={{
          maskPosition: `${mousePosition.x - maskSize / 2}px ${
            mousePosition.y - maskSize / 2
          }px`,
          maskSize: `${maskSize}px`,
        }}
        transition={{
          maskSize: { duration: 0.35, ease: EASE },
          maskPosition: { duration: 0.12, ease: "linear" },
        }}
      >
        <div className="absolute inset-0 z-0 h-full w-full bg-[#1A100C] opacity-50" />
        <div className="relative z-20 mx-auto max-w-4xl px-6 text-center text-3xl font-bold text-white sm:text-4xl">
          {children}
        </div>
      </motion.div>
    </div>
  );
};
