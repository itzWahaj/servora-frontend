"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useMotionValue, useSpring } from "motion/react";

const INTERACTIVE =
  "a, button, [role='button'], input, textarea, select, label, summary, [data-cursor='pointer'], .cursor-pointer";

export function CustomCursor() {
  const pathname = usePathname();
  const onDashboard = pathname?.startsWith("/dashboard") ?? false;
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);
  /** Sections like the SVG mask reveal already paint their own cursor */
  const [deferred, setDeferred] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 500, damping: 35, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 500, damping: 35, mass: 0.4 });

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const apply = () => {
      const ok = mq.matches && !onDashboard;
      setEnabled(ok);
      document.documentElement.classList.toggle("has-custom-cursor", ok);
    };
    apply();
    mq.addEventListener("change", apply);

    return () => {
      mq.removeEventListener("change", apply);
      document.documentElement.classList.remove("has-custom-cursor");
    };
  }, [onDashboard]);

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
      className="pointer-events-none fixed top-0 left-0 z-[10000] mix-blend-difference"
      style={{
        x: springX,
        y: springY,
        translateX: "-50%",
        translateY: "-50%",
      }}
    >
      <motion.span
        className="block rounded-full bg-white"
        initial={false}
        animate={{
          width: pressing ? 8 : hovering ? 18 : 10,
          height: pressing ? 8 : hovering ? 18 : 10,
          opacity: visible && !deferred ? 1 : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
      />
    </motion.div>
  );
}
