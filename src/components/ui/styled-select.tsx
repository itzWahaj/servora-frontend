"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type StyledSelectOption = {
  value: string;
  label: string;
};

type StyledSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: StyledSelectOption[];
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  disabled?: boolean;
  "aria-label"?: string;
};

export function StyledSelect({
  value,
  onChange,
  options,
  placeholder = "Select…",
  className,
  buttonClassName,
  disabled = false,
  "aria-label": ariaLabel,
}: StyledSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={cn(
          "flex w-full min-w-[11rem] items-center justify-between gap-2 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-left text-sm font-semibold text-[#2B1A15] transition hover:border-[#D9A51C]/50 focus:border-[#D9A51C] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50",
          open && "border-[#D9A51C] ring-2 ring-[#D9A51C]/20",
          buttonClassName
        )}
      >
        <span className="truncate">{selected?.label || placeholder}</span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-[#806D63] transition",
            open && "rotate-180 text-[#3A2018]"
          )}
        />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-50 mt-1.5 max-h-64 w-full min-w-[14rem] overflow-auto rounded-2xl border border-[#E9DED5] bg-white p-1.5 shadow-[0_16px_40px_rgba(58,32,24,0.14)]"
        >
          {options.map((opt) => {
            const isActive = opt.value === value;
            return (
              <li key={opt.value || "all"} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition",
                    isActive
                      ? "bg-[#3A2018] text-white"
                      : "text-[#2B1A15] hover:bg-[#F5EDE4]"
                  )}
                >
                  <span>{opt.label}</span>
                  {isActive ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
