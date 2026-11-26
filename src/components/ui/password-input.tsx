"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  label?: string;
};

export function PasswordInput({
  label,
  className,
  id,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const inputId = id || props.name || "password-input";

  return (
    <label className="block text-xs font-semibold text-[#806D63]">
      {label ? <span className="mb-1 block">{label}</span> : null}
      <div className="relative">
        <input
          {...props}
          id={inputId}
          type={visible ? "text" : "password"}
          className={cn(
            "w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] py-2.5 pr-11 pl-3 text-sm font-medium text-[#2B1A15] placeholder:text-[#806D63]/70 focus:border-[#D9A51C] focus:outline-none",
            className
          )}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg border border-[#E9DED5] bg-white p-1.5 text-[#3A2018] shadow-sm transition hover:border-[#D9A51C]/50 hover:bg-[#F5EDE4] hover:text-[#D9A51C]"
          aria-label={visible ? "Hide password" : "Show password"}
          tabIndex={-1}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" strokeWidth={2.25} />
          ) : (
            <Eye className="h-4 w-4" strokeWidth={2.25} />
          )}
        </button>
      </div>
    </label>
  );
}
