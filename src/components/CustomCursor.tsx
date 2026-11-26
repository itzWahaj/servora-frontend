"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

const INTERACTIVE =
  "a, button, [role='button'], input, textarea, select, label, summary, [data-cursor='pointer'], .cursor-pointer, [data-interactive]";

const HIDE_STYLE_ID = "foodies-hide-system-cursor";

function ensureCursorHidden(on: boolean) {
  document.documentElement.classList.toggle("has-custom-cursor", on);
  let tag = document.getElementById(HIDE_STYLE_ID) as HTMLStyleElement | null;
  if (on) {
    if (!tag) {
      tag = document.createElement("style");
      tag.id = HIDE_STYLE_ID;
      tag.textContent = `
        html.has-custom-cursor, html.has-custom-cursor *,
        html.has-custom-cursor *::before, html.has-custom-cursor *::after {
          cursor: none !important;
        }
        html.has-custom-cursor * {
          scrollbar-width: none !important;
        }
        html.has-custom-cursor *::-webkit-scrollbar {
          width: 0 !important;
          height: 0 !important;
          display: none !important;
        }
      `;
      document.head.appendChild(tag);
    }
    document.documentElement.style.cursor = "none";
    document.body.style.cursor = "none";
  } else {
    tag?.remove();
    document.documentElement.style.cursor = "";
    document.body.style.cursor = "";
  }
}

export function CustomCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);
  /** Sections that paint their own cursor */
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
      ensureCursorHidden(ok);
    };
    apply();
    mq.addEventListener("change", apply);

    return () => {
      mq.removeEventListener("change", apply);
      ensureCursorHidden(false);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    // Re-assert hide if something strips the class (route remounts, etc.)
    const keepHidden = () => ensureCursorHidden(true);
    keepHidden();
    const interval = window.setInterval(keepHidden, 1500);

    const onMove = (e: MouseEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const target = e.target as Element | null;
      const inOwnCursor = !!target?.closest?.("[data-own-cursor]");
      setDeferred(inOwnCursor);
      if (inOwnCursor) {
        // Allow that section's own cursor briefly; still prefer none OS-wide
        ensureCursorHidden(true);
      }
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
      ensureCursorHidden(true);
    };

    const onDown = () => setPressing(true);
    const onUp = () => setPressing(false);
    const onLeave = () => setVisible(false);
    const onEnter = () => {
      setVisible(true);
      ensureCursorHidden(true);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  // Keep a faint cursor even when "deferred" so the OS pointer never fills the gap
  const show = visible;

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
      <motion.span
        className="absolute top-1/2 left-1/2 block rounded-full border border-[#D9A51C]/70 bg-[#D9A51C]/12"
        style={{ translateX: "-50%", translateY: "-50%" }}
        initial={false}
        animate={{
          width: pressing ? 14 : hovering ? 36 : 22,
          height: pressing ? 14 : hovering ? 36 : 22,
          opacity: show ? (deferred ? 0.25 : hovering ? 1 : 0.55) : 0,
          scale: pressing ? 0.85 : 1,
        }}
        transition={{ type: "spring", stiffness: 320, damping: 22, mass: 0.4 }}
      />
      <motion.span
        className="absolute top-1/2 left-1/2 block rounded-full bg-[#3A2018] shadow-[0_0_0_1px_rgba(217,165,28,0.35)]"
        style={{ translateX: "-50%", translateY: "-50%" }}
        initial={false}
        animate={{
          width: pressing ? 5 : hovering ? 7 : 8,
          height: pressing ? 5 : hovering ? 7 : 8,
          opacity: show ? (deferred ? 0.35 : 1) : 0,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 26 }}
      />
    </motion.div>
  );
}
