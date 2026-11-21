"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

const INTERACTIVE =
  "a, button, [role='button'], input[type='button'], input[type='submit'], input[type='checkbox'], label, summary, [data-cursor='pointer'], .cursor-pointer, [data-interactive]";

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);
  /** Sections like the SVG mask reveal already paint their own cursor */
  const [deferred, setDeferred] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 380, damping: 28, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 380, damping: 28, mass: 0.35 });

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const apply = () => {
      const ok = mq.matches;
      setEnabled(ok);
      document.documentElement.classList.toggle("has-custom-cursor", ok);
    };
    apply();
    mq.addEventListener("change", apply);

    return () => {
      mq.removeEventListener("change", apply);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const onMove = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const target = e.target as Element | null;
      const inOwnCursor = !!target?.closest?.("[data-own-cursor]");
      setDeferred(inOwnCursor);
      setVisible(!inOwnCursor);
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest) {
        setHovering(false);
        setDeferred(false);
        return;
      }
      setDeferred(!!target.closest("[data-own-cursor]"));
      setHovering(!!target.closest(INTERACTIVE));
    };

    const onDown = () => setPressing(true);
    const onUp = () => setPressing(false);
    const onLeave = () => setVisible(false);
    const onEnter = () => setVisible(true);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[10000]"
      style={{
        x: springX,
        y: springY,
        translateX: "-50%",
        translateY: "-50%",
      }}
    >
      {/* Soft outer ring — expands smoothly on interactive hover */}
      <motion.span
        className="absolute top-1/2 left-1/2 block rounded-full border border-[#D9A51C]/70 bg-[#D9A51C]/12"
        style={{ translateX: "-50%", translateY: "-50%" }}
        initial={false}
        animate={{
          width: pressing ? 14 : hovering ? 36 : 22,
          height: pressing ? 14 : hovering ? 36 : 22,
          opacity: visible && !deferred ? (hovering ? 1 : 0.55) : 0,
          scale: pressing ? 0.85 : 1,
        }}
        transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.4 }}
      />
      {/* Inner espresso dot */}
      <motion.span
        className="absolute top-1/2 left-1/2 block rounded-full bg-[#3A2018] shadow-[0_0_0_1px_rgba(217,165,28,0.35)]"
        style={{ translateX: "-50%", translateY: "-50%" }}
        initial={false}
        animate={{
          width: pressing ? 5 : hovering ? 7 : 8,
          height: pressing ? 5 : hovering ? 7 : 8,
          opacity: visible && !deferred ? 1 : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }}
      />
    </motion.div>
  );
}
