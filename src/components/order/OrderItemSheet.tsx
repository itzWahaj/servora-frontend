"use client";

import React, { useMemo, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import type { ItemModifier, MenuItem } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";

type Props = {
  item: MenuItem | null;
  open: boolean;
  onClose: () => void;
  onAdd: (
    item: MenuItem,
    modifiers: ItemModifier[],
    quantity: number,
    notes: string
  ) => void;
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

export function OrderItemSheet({ item, open, onClose, onAdd }: Props) {
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  const display = item;
  const groups = useMemo(
    () => groupModifiers(display?.modifiers || []),
    [display]
  );

  // Reset when item changes (render-time adjust)
  const [forId, setForId] = useState<number | null>(null);
  if (display && display.id !== forId) {
    setForId(display.id);
    setQty(1);
    setNotes("");
    const initial: Record<number, boolean> = {};
    for (const mod of display.modifiers || []) {
      if (mod.is_default) initial[mod.id] = true;
    }
    setSelected(initial);
  }
  if (!display && forId !== null) {
    setForId(null);
  }

  if (!open || !display) return null;

  const chosen = (display.modifiers || []).filter((m) => selected[m.id]);
  const extras = chosen.reduce(
    (s, m) => s + Number(m.price_adjustment || 0),
    0
  );
  const line = (Number(display.price) + extras) * qty;
  const img = mediaUrl(display.image_url) || "";

  return (
    <div className="fixed inset-0 z-[85] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-[#1A100C]/55 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#E9DED5] bg-[#FFFCF7] shadow-2xl sm:rounded-3xl">
        <div className="relative h-44 shrink-0 bg-[#F5EDE4] sm:h-52">
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 rounded-full bg-white/90 p-2 text-[#2B1A15] shadow"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15]">
              {display.name}
            </h3>
            <p className="mt-1 text-sm text-[#806D63]">{display.description}</p>
            <p className="mt-2 text-sm font-bold text-[#3A2018]">
              {formatCurrency(Number(display.price))}
            </p>
          </div>

          {groups.map(([group, mods]) => (
            <div key={group}>
              <p className="text-xs font-bold tracking-wide text-[#806D63] uppercase">
                {group}
              </p>
              <ul className="mt-2 space-y-2">
                {mods.map((mod) => (
                  <li key={mod.id}>
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E9DED5] bg-white px-3 py-2.5 text-sm">
                      <span className="flex items-center gap-2 font-medium text-[#2B1A15]">
                        <input
                          type="checkbox"
                          checked={Boolean(selected[mod.id])}
                          onChange={() =>
                            setSelected((prev) => ({
                              ...prev,
                              [mod.id]: !prev[mod.id],
                            }))
                          }
                          className="accent-[#D9A51C]"
                        />
                        {mod.name}
                      </span>
                      <span className="text-[#806D63]">
                        {Number(mod.price_adjustment)
                          ? `+${formatCurrency(Number(mod.price_adjustment))}`
                          : "Free"}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <label className="block text-xs font-semibold text-[#3A2018]">
            Notes
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="No onions, extra spicy…"
              className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-sm outline-none focus:border-[#D9A51C]"
            />
          </label>

          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#3A2018]">Qty</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="rounded-full border border-[#E9DED5] bg-white p-2"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-6 text-center font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="rounded-full border border-[#E9DED5] bg-white p-2"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-[#E9DED5] p-4">
          <button
            type="button"
            onClick={() => {
              onAdd(display, chosen, qty, notes);
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9A51C] px-5 py-3.5 text-sm font-bold text-[#1A100C]"
          >
            Add to cart · {formatCurrency(line)}
          </button>
        </div>
      </div>
    </div>
  );
}
