"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Panel wrapper classes (size, bg, etc.) */
  panelClassName?: string;
  /** Overlay z-index */
  zIndexClassName?: string;
  /** Mobile sheet from bottom; desktop centered scale */
  sheetOnMobile?: boolean;
  labelledBy?: string;
  className?: string;
};

const ease = [0.22, 1, 0.36, 1] as const;

export function AnimatedModal({
  open,
  onClose,
  children,
  panelClassName,
  zIndexClassName = "z-50",
  sheetOnMobile = false,
  labelledBy,
  className,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={cn(
            "fixed inset-0 flex p-0 sm:p-4",
            sheetOnMobile
              ? "items-end justify-center sm:items-center"
              : "items-center justify-center",
            zIndexClassName,
            className
          )}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease }}
        >
          <motion.button
            type="button"
            aria-label="Close dialog"
            className="absolute inset-0 bg-[#1A100C]/55 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={labelledBy}
            className={cn(
              "relative z-10 w-full overflow-hidden shadow-2xl",
              sheetOnMobile
                ? "rounded-t-3xl sm:rounded-3xl"
                : "rounded-3xl",
              panelClassName
            )}
            initial={
              sheetOnMobile
                ? { opacity: 0, y: 48, scale: 0.98 }
                : { opacity: 0, y: 18, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              sheetOnMobile
                ? { opacity: 0, y: 36, scale: 0.98 }
                : { opacity: 0, y: 12, scale: 0.97 }
            }
            transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
