"use client";

import { cn } from "@/lib/utils";

type ServoraLogoProps = {
  className?: string;
  size?: number;
  priority?: boolean;
  /** Show wordmark beside the mark */
  withWordmark?: boolean;
  wordmarkClassName?: string;
};

export function ServoraLogo({
  className,
  size = 36,
  priority,
  withWordmark = false,
  wordmarkClassName,
}: ServoraLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/servora-mark.svg"
        alt="Servora"
        width={size}
        height={size}
        {...(priority ? { fetchPriority: "high" as const } : {})}
        className="shrink-0 rounded-[22%] shadow-[0_8px_24px_rgba(0,0,0,0.35)]"
      />
      {withWordmark ? (
        <span
          className={cn(
            "font-[family-name:var(--font-display)] text-lg font-bold tracking-tight text-white",
            wordmarkClassName,
          )}
        >
          Servora
        </span>
      ) : null}
    </span>
  );
}
