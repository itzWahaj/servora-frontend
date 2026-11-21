"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Clock, Sparkles, X } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { Category, ItemModifier, MenuItem } from "@/types";

type Props = {
  item: MenuItem | null;
  category?: Category;
  open: boolean;
  onClose: () => void;
  onEdit: (item: MenuItem) => void;
};

function groupModifiers(mods: ItemModifier[]) {
  const map = new Map<string, ItemModifier[]>();
  for (const mod of mods) {
    const key = mod.group_name || "Options";
    const list = map.get(key) || [];
    list.push(mod);
    map.set(key, list);
  }
  return Array.from(map.entries());
}

export function MenuItemPreviewModal({
  item,
  category,
  open,
  onClose,
  onEdit,
}: Props) {
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!item) {
      setSelected({});
      return;
    }
    const initial: Record<number, boolean> = {};
    for (const mod of item.modifiers || []) {
      if (mod.is_default) initial[mod.id] = true;
    }
    setSelected(initial);
  }, [item]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const groups = useMemo(
    () => groupModifiers(item?.modifiers || []),
    [item]
  );

  const extras = useMemo(() => {
    if (!item?.modifiers) return 0;
    return item.modifiers.reduce((sum, mod) => {
      return selected[mod.id] ? sum + Number(mod.price_adjustment || 0) : sum;
    }, 0);
  }, [item, selected]);

  if (!open || !item) return null;

  const imageSrc = item.image_url || category?.image_url || "";
  const total = Number(item.price || 0) + extras;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#2B1A15]/55 p-0 sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.name} preview`}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-[#FFFCF7] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 shrink-0 bg-[#F5EDE4] overflow-hidden">
          {imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageSrc}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-bold text-[#806D63]">
              No image
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B1A15]/70 via-transparent to-[#2B1A15]/20" />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full bg-white/95 p-2 text-[#3A2018] shadow-sm transition hover:bg-white"
            aria-label="Close preview"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                {item.category_name || category?.name || "Menu"}
              </p>
              <h2 className="text-xl font-black text-white leading-tight">
                {item.name}
              </h2>
            </div>
            {item.is_featured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#D9A51C] px-2 py-0.5 text-[10px] font-black text-[#3A2018]">
                <Sparkles className="h-3 w-3" />
                Featured
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-[#806D63] leading-relaxed">
              {item.description || "No description yet."}
            </p>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F5EDE4] px-2 py-1 text-[11px] font-mono font-bold text-[#3A2018]">
              <Clock className="h-3 w-3 text-[#D9A51C]" />
              {item.prep_time_minutes}m
            </span>
          </div>

          {!item.is_available ? (
            <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-xs font-bold text-[#D9362B]">
              Currently 86&apos;d — not shown as orderable to guests
            </p>
          ) : null}

          {item.allergens?.length ? (
            <div className="flex flex-wrap gap-1.5">
              {item.allergens.map((alg) => (
                <span
                  key={alg}
                  className="rounded-md border border-[#E9DED5] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#806D63]"
                >
                  {alg}
                </span>
              ))}
            </div>
          ) : null}

          {groups.length > 0 ? (
            <div className="space-y-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#806D63]">
                Customize (guest view)
              </p>
              {groups.map(([group, mods]) => (
                <div key={group} className="space-y-2">
                  <p className="text-xs font-bold text-[#2B1A15]">{group}</p>
                  <div className="space-y-1.5">
                    {mods.map((mod) => {
                      const on = Boolean(selected[mod.id]);
                      return (
                        <button
                          key={mod.id}
                          type="button"
                          onClick={() =>
                            setSelected((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                            on
                              ? "border-[#3A2018] bg-[#3A2018] text-white"
                              : "border-[#E9DED5] bg-white text-[#2B1A15] hover:border-[#D9A51C]/60"
                          }`}
                        >
                          <span className="text-xs font-semibold">{mod.name}</span>
                          <span
                            className={`font-mono text-[11px] font-bold ${
                              on ? "text-[#D9A51C]" : "text-[#806D63]"
                            }`}
                          >
                            {Number(mod.price_adjustment) > 0
                              ? `+${formatCurrency(mod.price_adjustment)}`
                              : Number(mod.price_adjustment) < 0
                                ? formatCurrency(mod.price_adjustment)
                                : "Included"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#806D63]">No modifiers on this item.</p>
          )}
        </div>

        <div className="shrink-0 border-t border-[#E9DED5] bg-white p-4 space-y-3">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#806D63]">
                Guest total
              </p>
              <p className="text-2xl font-black font-mono text-[#3A2018]">
                {formatCurrency(total)}
              </p>
              {extras > 0 ? (
                <p className="text-[11px] text-[#806D63]">
                  Base {formatCurrency(item.price)} + extras{" "}
                  {formatCurrency(extras)}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => {
                onEdit(item);
                onClose();
              }}
              className="rounded-xl bg-[#3A2018] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#4A2A20] active:scale-95"
            >
              Edit item
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
