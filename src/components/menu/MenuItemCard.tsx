"use client";

import React from "react";
import {
  Clock,
  Edit2,
  Eye,
  Layers,
  Power,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import type { Category, MenuItem } from "@/types";

type Props = {
  item: MenuItem;
  category?: Category;
  selected?: boolean;
  onPreview: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onToggleAvailability: (id: number) => void;
  onToggleFeatured: (id: number, next: boolean) => void;
  onDelete: (id: number) => void;
};

export function MenuItemCard({
  item,
  category,
  selected = false,
  onPreview,
  onEdit,
  onToggleAvailability,
  onToggleFeatured,
  onDelete,
}: Props) {
  const imageSrc = mediaUrl(item.image_url || category?.image_url || "");

  return (
    <article
      data-interactive
      className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-white shadow-sm transition-all duration-300 ease-out will-change-transform ${
        selected
          ? "border-[#3A2018] ring-2 ring-[#3A2018]/25 shadow-lg -translate-y-1"
          : "border-[#E9DED5] hover:border-[#D9A51C]/55 hover:shadow-md hover:-translate-y-1"
      } ${!item.is_available ? "opacity-80" : ""} active:scale-[0.985]`}
    >
      <button
        type="button"
        onClick={() => onPreview(item)}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#F5EDE4] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D9A51C]"
        aria-label={`Preview ${item.name}`}
      >
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out ${
              selected ? "scale-110" : "scale-100 group-hover:scale-110"
            }`}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#806D63]">
            No image
          </span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#3A2018]/65 via-transparent to-transparent" />

        <div className="absolute inset-0 flex items-center justify-center bg-[#2B1A15]/0 opacity-0 transition-all duration-300 group-hover:bg-[#2B1A15]/25 group-hover:opacity-100">
          <span className="inline-flex translate-y-2 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-[#3A2018] shadow-sm transition duration-300 group-hover:translate-y-0">
            <Eye className="h-3.5 w-3.5 text-[#D9A51C]" />
            Public page preview
          </span>
        </div>

        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <span className="inline-flex max-w-[70%] items-center gap-1.5 rounded-full border border-[#E9DED5] bg-white/95 py-0.5 pl-0.5 pr-2.5 font-bold text-[#2B1A15] shadow-sm">
            {category?.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={category.image_url}
                alt=""
                className="h-6 w-6 shrink-0 rounded-[8px] object-cover"
              />
            ) : null}
            <span className="truncate text-[10px]">
              {item.category_name || category?.name}
            </span>
          </span>
          {item.is_featured ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D9A51C] px-2 py-0.5 text-[10px] font-black text-[#3A2018] shadow-sm">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          ) : null}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md ${
              item.is_available
                ? "bg-[#4D8A35]/90 text-white"
                : "bg-[#D9362B]/90 text-white"
            }`}
          >
            {item.is_available ? "In Stock" : "Sold Out"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[#3A2018]/70 px-2 py-0.5 font-mono text-[11px] text-white backdrop-blur-md">
            <Clock className="h-3 w-3 text-[#D9A51C]" />
            {item.prep_time_minutes}m
          </span>
        </div>
      </button>

      <div className="flex flex-1 flex-col justify-between space-y-2 p-4">
        <button
          type="button"
          onClick={() => onPreview(item)}
          className="w-full text-left focus:outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-[#D9A51C]"
        >
          <h3 className="text-base font-bold leading-snug text-[#2B1A15] transition-colors group-hover:text-[#3A2018]">
            {item.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#806D63]">
            {item.description}
          </p>
          {item.allergens?.length ? (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {item.allergens.map((alg) => (
                <span
                  key={alg}
                  className="rounded border border-[#E9DED5] bg-[#F5EDE4] px-1.5 py-0.5 text-[10px] text-[#806D63]"
                >
                  {alg}
                </span>
              ))}
            </div>
          ) : null}
          {item.modifiers && item.modifiers.length > 0 ? (
            <div className="mt-2 flex items-center gap-1 text-[11px] text-[#806D63]">
              <Layers className="h-3 w-3 text-[#D9A51C]" />
              <span>{item.modifiers.length} add-ons / modifiers</span>
            </div>
          ) : null}
        </button>

        <div className="mt-3 flex items-center justify-between border-t border-[#E9DED5] pt-3">
          <span className="font-mono text-base font-black text-[#3A2018]">
            {formatCurrency(item.price)}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAvailability(item.id);
              }}
              className={`rounded-lg border p-1.5 transition active:scale-90 ${
                item.is_available
                  ? "border-[#E9DED5] bg-[#F5EDE4] text-[#806D63] hover:bg-[#E9DED5]"
                  : "border-[#4D8A35]/40 bg-[#4D8A35]/15 text-[#4D8A35]"
              }`}
              title={
                item.is_available
                  ? "Mark sold out (hide from diners)"
                  : "Mark in stock (available to order)"
              }
              aria-label={
                item.is_available ? "Mark sold out" : "Mark in stock"
              }
            >
              <Power className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFeatured(item.id, !item.is_featured);
              }}
              className={`rounded-lg border p-1.5 transition active:scale-90 ${
                item.is_featured
                  ? "border-[#D9A51C]/50 bg-[#D9A51C]/20 text-[#3A2018]"
                  : "border-[#E9DED5] bg-[#F5EDE4] text-[#806D63] hover:bg-[#E9DED5]"
              }`}
              title={item.is_featured ? "Remove featured" : "Mark featured"}
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(item);
              }}
              className="rounded-lg bg-[#F5EDE4] p-1.5 text-[#806D63] transition hover:bg-[#E9DED5] hover:text-[#3A2018] active:scale-90"
              title="Edit item"
            >
              <Edit2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (
                  window.confirm(
                    `Delete “${item.name}”? This cannot be undone.`
                  )
                ) {
                  onDelete(item.id);
                }
              }}
              className="rounded-lg bg-[#F5EDE4] p-1.5 text-[#806D63] transition hover:bg-[#D9362B]/10 hover:text-[#D9362B] active:scale-90"
              title="Delete item"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
