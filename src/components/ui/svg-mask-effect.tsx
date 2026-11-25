"use client";
import { useState, useEffect, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export const MaskContainer = ({
  children,
  revealText,
  size = 10,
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
  const [center, setCenter] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { amount: 0.35, once: false });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const syncCenter = () => {
      const rect = el.getBoundingClientRect();
      setCenter({ x: rect.width / 2, y: rect.height / 2 });
    };
    syncCenter();

    const ro = new ResizeObserver(syncCenter);
    ro.observe(el);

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
      ro.disconnect();
      el.removeEventListener("mousemove", updateMousePosition);
      el.removeEventListener("mouseenter", onEnter);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  const pos = isInside ? mousePosition : center;

  // Cursor anywhere on section → full spotlight. In view (scroll) → mid reveal at center.
  const maskSize = reduce
    ? revealSize
    : isInside
      ? revealSize
      : inView
        ? Math.max(size * 12, 220)
        : 0;

  return (
    <motion.div
      ref={containerRef}
      data-own-cursor=""
      className={cn("relative h-screen", className)}
      animate={{
        backgroundColor: isInside ? "#1A100C" : "#FFFCF7",
      }}
      transition={{
        backgroundColor: { duration: 0.4, ease: EASE },
      }}
    >
      <motion.div
        className="absolute flex h-full w-full items-center justify-center bg-[#1A100C] text-6xl [mask-image:url(/mask.svg)] [mask-repeat:no-repeat] [mask-size:40px]"
        animate={{
          maskPosition: `${pos.x - maskSize / 2}px ${pos.y - maskSize / 2}px`,
          maskSize: `${maskSize}px`,
        }}
        transition={{
          maskSize: { duration: 0.5, ease: EASE },
          maskPosition: {
            duration: isInside ? 0.12 : 0.5,
            ease: isInside ? "linear" : EASE,
          },
        }}
      >
        <div className="absolute inset-0 z-0 h-full w-full bg-[#1A100C] opacity-50" />
        <div className="relative z-20 mx-auto max-w-4xl px-6 text-center text-3xl font-bold text-white sm:text-4xl">
          {children}
        </div>
      </motion.div>

      <div className="flex h-full w-full items-center justify-center">
        {revealText}
      </div>
    </motion.div>
  );
};
