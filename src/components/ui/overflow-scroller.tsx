"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
};

/**
 * Overflow container with a DOM scrollbar rail.
 * Native OS scrollbars ignore `cursor: none`, so this keeps the custom cursor.
 */
export function OverflowScroller({
  children,
  className,
  contentClassName,
}: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [metrics, setMetrics] = useState({
    needed: false,
    thumbWidth: 48,
    thumbLeft: 0,
  });

  const sync = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const { scrollWidth, clientWidth, scrollLeft } = el;
    const needed = scrollWidth > clientWidth + 1;
    if (!needed) {
      setMetrics({ needed: false, thumbWidth: 48, thumbLeft: 0 });
      return;
    }
    const ratio = clientWidth / scrollWidth;
    const thumbWidth = Math.max(40, Math.round(clientWidth * ratio));
    const maxLeft = clientWidth - thumbWidth;
    const maxScroll = scrollWidth - clientWidth;
    const thumbLeft =
      maxScroll <= 0 ? 0 : Math.round((scrollLeft / maxScroll) * maxLeft);
    setMetrics({ needed, thumbWidth, thumbLeft });
  }, []);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    sync();
    const onScroll = () => sync();
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(() => sync());
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", onScroll);
      ro.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [sync]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragging.current) return;
      const el = viewportRef.current;
      const track = trackRef.current;
      if (!el || !track) return;
      const rect = track.getBoundingClientRect();
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 0) return;
      const thumbW = metrics.thumbWidth;
      const usable = Math.max(1, rect.width - thumbW);
      const x = e.clientX - rect.left - thumbW / 2;
      const pct = Math.min(1, Math.max(0, x / usable));
      el.scrollLeft = pct * maxScroll;
    };
    const onUp = () => {
      dragging.current = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [metrics.thumbWidth]);

  return (
    <div className={cn("relative", className)}>
      <div
        ref={viewportRef}
        className={cn(
          "overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
          contentClassName
        )}
      >
        {children}
      </div>
      {metrics.needed ? (
        <div
          ref={trackRef}
          className="relative mx-4 mt-2 mb-3 h-1.5 rounded-full bg-[#E9DED5]"
          data-interactive
          onPointerDown={(e) => {
            const el = viewportRef.current;
            const track = trackRef.current;
            if (!el || !track) return;
            const rect = track.getBoundingClientRect();
            const maxScroll = el.scrollWidth - el.clientWidth;
            if (maxScroll <= 0) return;
            const thumbW = metrics.thumbWidth;
            const usable = Math.max(1, rect.width - thumbW);
            const x = e.clientX - rect.left - thumbW / 2;
            const pct = Math.min(1, Math.max(0, x / usable));
            el.scrollLeft = pct * maxScroll;
            dragging.current = true;
          }}
        >
          <div
            role="scrollbar"
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            className="absolute top-1/2 -translate-y-1/2 rounded-full bg-[#3A2018] shadow-[0_0_0_2px_rgba(217,165,28,0.35)]"
            style={{
              left: metrics.thumbLeft,
              width: metrics.thumbWidth,
              height: 6,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              dragging.current = true;
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
