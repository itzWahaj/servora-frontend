"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { LANDING_FOOD } from "@/lib/landing-images";
import { useTenantPublic } from "@/lib/tenant-public-context";

const FALLBACK = LANDING_FOOD.plating;

type LandingMenuModalProps = {
  open: boolean;
  onClose: () => void;
};

export function LandingMenuModal({ open, onClose }: LandingMenuModalProps) {
  const { restaurant, basePath, categories, menuItems, menuLoading } =
    useTenantPublic();
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const canOrder = restaurant.is_accepting_orders;

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_active && c.slug !== "extra-toppings")
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories],
  );

  const effectiveCategoryId =
    open && activeCategories.length > 0
      ? activeCategories.some((c) => c.id === activeCategoryId)
        ? activeCategoryId
        : activeCategories[0].id
      : null;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const visibleItems = useMemo(() => {
    if (effectiveCategoryId == null) return [];
    return menuItems.filter(
      (item) => item.is_available && item.category_id === effectiveCategoryId,
    );
  }, [menuItems, effectiveCategoryId]);

  const activeCategory = activeCategories.find(
    (c) => c.id === effectiveCategoryId,
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-[#1A100C]/65 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="landing-menu-title"
            initial={{ opacity: 0, y: 56, scale: 0.97, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 28, scale: 0.98, filter: "blur(2px)" }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            className="relative z-10 flex h-[92svh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-[#FFFCF7] shadow-2xl sm:h-[min(88vh,720px)] sm:rounded-3xl"
          >
            <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E9DED5] px-5 py-4 sm:gap-4 sm:px-7 sm:py-5">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
                  {restaurant.name}
                </p>
                <h2
                  id="landing-menu-title"
                  className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15] sm:text-3xl"
                >
                  Menu
                </h2>
                <p className="mt-1 text-sm text-[#806D63]">
                  {activeCategory
                    ? `${activeCategory.name} · fresh from the kitchen`
                    : "Browse categories and plates"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {canOrder ? (
                  <Link
                    href={`${basePath}/menu`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#D9A51C] px-2.5 py-2 text-[11px] font-bold text-[#1A100C] shadow-sm transition hover:bg-[#C49418] sm:px-4 sm:text-sm"
                  >
                    <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span className="sm:hidden">Order</span>
                    <span className="hidden sm:inline">Order online</span>
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15] transition hover:bg-[#F5EDE4]"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col md:flex-row">
              <aside className="flex max-h-[38%] min-h-0 shrink-0 flex-col border-b border-[#E9DED5] md:max-h-none md:w-56 md:border-r md:border-b-0">
                <div className="lounge-scroll flex gap-2 overflow-x-auto px-4 py-3 md:min-h-0 md:flex-1 md:flex-col md:gap-1 md:overflow-x-hidden md:overflow-y-auto md:px-3 md:py-4">
                  {activeCategories.map((category) => {
                    const selected = category.id === effectiveCategoryId;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setActiveCategoryId(category.id)}
                        className={`shrink-0 rounded-full px-3.5 py-2 text-left text-sm font-medium transition md:w-full md:rounded-xl md:px-3 ${
                          selected
                            ? "bg-[#3A2018] text-white"
                            : "bg-[#F5EDE4] text-[#3A2018] hover:bg-[#E9DED5] md:bg-transparent md:hover:bg-[#F5EDE4]"
                        }`}
                      >
                        <span className="block">{category.name}</span>
                        {typeof category.items_count === "number" && (
                          <span
                            className={`mt-0.5 hidden text-xs md:block ${
                              selected ? "text-white/70" : "text-[#806D63]"
                            }`}
                          >
                            {category.items_count}{" "}
                            {category.items_count === 1 ? "item" : "items"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </aside>

              <div className="lounge-scroll min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
                {menuLoading ? (
                  <p className="py-16 text-center text-sm text-[#806D63]">
                    Loading the menu…
                  </p>
                ) : visibleItems.length === 0 ? (
                  <p className="py-16 text-center text-sm text-[#806D63]">
                    No dishes in this category right now.
                  </p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {visibleItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex gap-3 overflow-hidden rounded-2xl border border-[#E9DED5] bg-white p-2.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.image_url || FALLBACK}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
                        />
                        <div className="min-w-0 flex-1 py-0.5">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-sm font-semibold text-[#2B1A15] sm:text-base">
                              {item.name}
                            </h3>
                            <p className="shrink-0 font-mono text-sm font-bold text-[#3A2018]">
                              {formatCurrency(item.price)}
                            </p>
                          </div>
                          {item.description ? (
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#806D63] sm:text-sm">
                              {item.description}
                            </p>
                          ) : null}
                          {item.is_featured ? (
                            <span className="mt-2 inline-block rounded-full bg-[#D9A51C]/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#8A6A10] uppercase">
                              Featured
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
