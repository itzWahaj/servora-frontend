"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, Link2 } from "lucide-react";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";

type Props = {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: "menu" | "categories" | "logos";
  inputClass?: string;
  /** object-contain for logos; cover for menu photos */
  previewFit?: "cover" | "contain";
  hint?: string;
};

export function ImageUploadField({
  label,
  value,
  onChange,
  folder = "menu",
  inputClass = "",
  previewFit = "cover",
  hint,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const { url } = await api.uploadImage(file, folder);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-[#2B1A15]">{label}</label>

      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-[#E9DED5] bg-[#FFFCF7]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mediaUrl(value)}
            alt=""
            className={
              previewFit === "contain"
                ? "mx-auto h-28 w-auto max-w-full object-contain p-3"
                : "h-28 w-full object-cover"
            }
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-3.5 py-2 text-xs font-semibold text-[#3A2018] transition hover:bg-[#E9DED5] disabled:opacity-60"
        >
          {uploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ImagePlus className="h-3.5 w-3.5" />
          )}
          {uploading ? "Uploading…" : "Upload image"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0] ?? null)}
        />
      </div>

      <div className="relative">
        <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#806D63]" />
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL…"
          className={`${inputClass} pl-9`}
        />
      </div>

      {error ? (
        <p className="text-[11px] font-medium text-[#D9362B]">{error}</p>
      ) : (
        <p className="text-[10px] text-[#806D63]">
          {hint || "JPEG, PNG, WebP or GIF · max 8 MB"}
        </p>
      )}
    </div>
  );
}
