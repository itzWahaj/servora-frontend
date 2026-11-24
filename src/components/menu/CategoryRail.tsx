"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Category, MenuItem } from "@/types";
import { mediaUrl } from "@/lib/mediaUrl";

type Props = {
  categories: Category[];
  menuItems: MenuItem[];
  activeCategoryId: number | "all";
  onSelect: (id: number | "all") => void;
};

const DRAG_THRESHOLD = 10;

export function CategoryRail({
  categories,
  menuItems,
  activeCategoryId,
  onSelect,
}: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number | null;
    startX: number;
    scrollLeft: number;
    dragging: boolean;
  }>({ pointerId: null, startX: 0, scrollLeft: 0, dragging: false });
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const sameId = (a: number | "all", b: number | "all") =>
    a === "all" || b === "all" ? a === b : Number(a) === Number(b);

  const itemCategoryId = (item: MenuItem) =>
    Number(
      item.category_id ??
        (item as MenuItem & { category?: number }).category ??
        0
    );

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft < max - 4);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    const ro = new ResizeObserver(updateArrows);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", updateArrows);
      ro.disconnect();
    };
  }, [updateArrows, categories.length]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({
      left: dir * Math.max(220, el.clientWidth * 0.55),
      behavior: "smooth",
    });
  };

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      if (el.scrollWidth <= el.clientWidth) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    if (!el || e.button !== 0) return;
    // Don't start drag from interactive controls — let buttons receive the click.
    const target = e.target as HTMLElement | null;
    if (target?.closest("button")) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      dragging: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    const drag = dragRef.current;
    if (!el || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.dragging) {
      if (Math.abs(dx) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    el.scrollLeft = drag.scrollLeft - dx;
  };

  const endDrag = (e: React.PointerEvent) => {
    const el = scrollerRef.current;
    const drag = dragRef.current;
    if (drag.pointerId !== e.pointerId) return;
    if (drag.dragging && el) {
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    drag.pointerId = null;
    drag.dragging = false;
  };

  const pick = (id: number | "all") => {
    if (dragRef.current.dragging) return;
    onSelect(id);
  };

  return (
    <div className="relative">
      {canLeft ? (
        <button
          type="button"
          aria-label="Scroll categories left"
          onClick={() => scrollByAmount(-1)}
          className="absolute top-6 left-0 z-10 flex h-9 w-9 -translate-x-1 items-center justify-center rounded-full border border-[#E9DED5] bg-white/95 text-[#3A2018] shadow-md transition hover:scale-105 hover:border-[#D9A51C]/50 active:scale-95"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      ) : null}
      {canRight ? (
        <button
          type="button"
          aria-label="Scroll categories right"
          onClick={() => scrollByAmount(1)}
          className="absolute top-6 right-0 z-10 flex h-9 w-9 translate-x-1 items-center justify-center rounded-full border border-[#E9DED5] bg-white/95 text-[#3A2018] shadow-md transition hover:scale-105 hover:border-[#D9A51C]/50 active:scale-95"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      ) : null}

      <div
        className={`pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#FFFCF7] to-transparent transition-opacity ${
          canLeft ? "opacity-100" : "opacity-0"
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#FFFCF7] to-transparent transition-opacity ${
          canRight ? "opacity-100" : "opacity-0"
        }`}
      />

      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className="lounge-scroll flex cursor-grab items-start gap-4 overflow-x-auto px-1 pt-1 pb-3 active:cursor-grabbing [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <button
          type="button"
          onClick={() => pick("all")}
          className="group flex w-[88px] shrink-0 flex-col items-center gap-2 transition active:scale-95"
        >
          <span
            className={`rounded-[18px] p-0.5 transition-all duration-300 ${
              sameId(activeCategoryId, "all")
                ? "scale-105 ring-2 ring-[#3A2018] ring-offset-2 ring-offset-[#FFFCF7]"
                : "group-hover:scale-105"
            }`}
          >
            <span
              className={`flex h-16 w-16 items-center justify-center rounded-2xl text-xs font-black transition-colors duration-300 ${
                sameId(activeCategoryId, "all")
                  ? "bg-[#3A2018] text-white"
                  : "border border-[#E9DED5] bg-[#F5EDE4] text-[#3A2018] group-hover:border-[#D9A51C]/60 group-hover:bg-white"
              }`}
            >
              All
            </span>
          </span>
          <span
            className={`px-0.5 text-center text-[11px] leading-snug transition-colors ${
              sameId(activeCategoryId, "all")
                ? "font-extrabold text-[#3A2018]"
                : "font-semibold text-[#806D63] group-hover:text-[#3A2018]"
            }`}
          >
            All ({menuItems.length})
          </span>
        </button>

        {categories.map((cat) => {
          const count = menuItems.filter(
            (i) => itemCategoryId(i) === Number(cat.id)
          ).length;
          const isSelected = sameId(activeCategoryId, cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => pick(Number(cat.id))}
              className="group flex w-[88px] shrink-0 flex-col items-center gap-2 transition active:scale-95"
              title={`${cat.name} (${count})`}
            >
              <span
                className={`rounded-[18px] p-0.5 transition-all duration-300 ${
                  isSelected
                    ? "scale-105 ring-2 ring-[#3A2018] ring-offset-2 ring-offset-[#FFFCF7]"
                    : "group-hover:scale-105"
                }`}
              >
                <span
                  className={`block h-16 w-16 overflow-hidden rounded-2xl bg-[#F5EDE4] transition ${
                    isSelected
                      ? ""
                      : "border border-[#E9DED5] group-hover:border-[#D9A51C]/60"
                  }`}
                >
                  {cat.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={mediaUrl(cat.image_url)}
                      alt={cat.name}
                      draggable={false}
                      className={`block h-full w-full object-cover object-center transition-transform duration-500 ease-out ${
                        isSelected
                          ? "scale-110"
                          : "scale-100 group-hover:scale-110"
                      }`}
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-[10px] font-bold text-[#806D63]">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </span>
              </span>
              <span
                className={`line-clamp-2 min-h-[2.4em] px-0.5 text-center text-[11px] leading-snug transition-colors ${
                  isSelected
                    ? "font-extrabold text-[#3A2018]"
                    : "font-semibold text-[#806D63] group-hover:text-[#3A2018]"
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
