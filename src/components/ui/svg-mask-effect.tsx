"use client";
import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export const MaskContainer = ({
  children,
  revealText,
  size = 40,
  revealSize = 500,
  className,
}: {
  children?: string | React.ReactNode;
  revealText?: string | React.ReactNode;
  size?: number;
  revealSize?: number;
  className?: string;
}) => {
  const [isHovered, setIsHovered] = useState(false);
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
      setIsHovered(false);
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

  // Tiny circle while moving in the section; expands with ease when over the copy
  const maskSize = !isInside ? 0 : isHovered ? revealSize : size;

  return (
    <div
      ref={containerRef}
      data-own-cursor=""
      className={cn(
        "relative h-screen overflow-hidden bg-[#FFFCF7]",
        className
      )}
    >
      {/* Quote underneath — visible outside the circle only */}
      <div className="relative z-0 flex h-full w-full items-center justify-center">
        {revealText}
      </div>

      {/* Circular spotlight — Webkit* props required or text leaks outside the mask */}
      <motion.div
        className="pointer-events-none absolute inset-0 z-10 flex h-full w-full items-center justify-center bg-[#1A100C] [mask-image:url(/mask.svg)] [mask-repeat:no-repeat] [mask-size:40px] [-webkit-mask-image:url(/mask.svg)] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:40px]"
        animate={{
          WebkitMaskPosition: `${mousePosition.x - maskSize / 2}px ${
            mousePosition.y - maskSize / 2
          }px`,
          WebkitMaskSize: `${maskSize}px`,
          maskPosition: `${mousePosition.x - maskSize / 2}px ${
            mousePosition.y - maskSize / 2
          }px`,
          maskSize: `${maskSize}px`,
        }}
        transition={{
          WebkitMaskSize: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
          maskSize: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
          WebkitMaskPosition: { duration: 0.12, ease: "linear" },
          maskPosition: { duration: 0.12, ease: "linear" },
        }}
      >
        <div className="absolute inset-0 z-0 h-full w-full bg-[#1A100C] opacity-50" />
        <div
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="pointer-events-auto relative z-20 mx-auto max-w-4xl px-6 text-center text-3xl font-bold text-white sm:text-4xl"
        >
          {children}
        </div>
      </motion.div>
    </div>
  );
};
