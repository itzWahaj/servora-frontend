"use client";

import { usePathname } from "next/navigation";
import { motion } from "motion/react";

export function DashboardPageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  // No AnimatePresence/mode="wait" — that unmounts the page segment and
  // triggers Next.js instant-navigation validation errors.
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="dashboard-page min-h-full"
    >
      {children}
    </motion.div>
  );
}
