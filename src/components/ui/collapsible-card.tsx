"use client";

import React, { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

function readStoredOpen(storageKey: string | undefined, fallback: boolean) {
  if (!storageKey || typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === "1") return true;
    if (raw === "0") return false;
  } catch {
    /* ignore */
  }
  return fallback;
}

type CollapsibleCardProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Persist open/closed in localStorage under this key */
  storageKey?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  /** Extra classes on the header button */
  headerClassName?: string;
};

export function CollapsibleCard({
  title,
  description,
  icon: Icon,
  defaultOpen = true,
  open: openProp,
  onOpenChange,
  storageKey,
  headerRight,
  children,
  className,
  bodyClassName,
  headerClassName,
}: CollapsibleCardProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const [hydrated, setHydrated] = useState(!storageKey);
  const controlled = typeof openProp === "boolean";
  const open = controlled ? openProp : uncontrolledOpen;
  const panelId = useId();

  useEffect(() => {
    if (!storageKey) return;
    setUncontrolledOpen(readStoredOpen(storageKey, defaultOpen));
    setHydrated(true);
  }, [storageKey, defaultOpen]);

  const setOpen = (next: boolean) => {
    if (!controlled) setUncontrolledOpen(next);
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        /* ignore */
      }
    }
    onOpenChange?.(next);
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border border-[#E9DED5] bg-white shadow-sm",
        className
      )}
    >
      <div
        className={cn(
          "flex items-start gap-2 border-b border-transparent px-4 py-3 sm:px-5 sm:py-4",
          headerClassName
        )}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-2xl px-2 py-1 text-left transition-colors hover:bg-[#FFFCF7]"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {Icon ? (
                <Icon className="h-4 w-4 shrink-0 text-[#D9A51C]" />
              ) : null}
              <h3 className="text-sm font-bold text-[#3A2018]">{title}</h3>
            </div>
            {description ? (
              <p className="mt-1 text-xs text-[#806D63]">{description}</p>
            ) : null}
          </div>
          <motion.span
            animate={{ rotate: open ? 0 : -90 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E9DED5] bg-[#F5EDE4] text-[#3A2018]"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </button>
        {headerRight ? (
          <div className="mt-1 flex shrink-0 items-center gap-2 pr-1">
            {headerRight}
          </div>
        ) : null}
      </div>

      <AnimatePresence initial={false}>
        {hydrated && open ? (
          <motion.div
            id={panelId}
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className={cn("space-y-4 border-t border-[#E9DED5] px-6 py-5", bodyClassName)}>
              {children}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
