"use client";

import React, { useState } from "react";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Clock,
  Sparkles,
  Layers,
  FolderPlus,
  Power,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { MenuItemModal } from "@/components/menu/MenuItemModal";
import { CategoryModal } from "@/components/menu/CategoryModal";
import { formatCurrency } from "@/lib/utils";
import { MenuItem } from "@/types";

export default function MenuPage() {
  const {
    categories,
    menuItems,
    menuLoading,
    menuError,
    refreshMenu,
    toggleItemAvailability,
    deleteMenuItem,
  } = useRestaurant();

  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Filter items
  const filteredItems = menuItems.filter((item) => {
    const matchesCategory =
      activeCategoryId === "all" || item.category_id === activeCategoryId;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setIsItemModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingItem(null);
    setIsItemModalOpen(true);
  };

  if (menuLoading && menuItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-[#806D63]">
        <div className="h-8 w-8 rounded-full border-2 border-[#E9DED5] border-t-[#3A2018] animate-spin" />
        <p className="text-sm font-semibold">Loading menu catalog…</p>
      </div>
    );
  }

  if (menuError && menuItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center px-6">
        <p className="text-sm font-semibold text-[#D9362B]">
          Could not load menu. Start Django on{" "}
          <span className="font-mono">:8000</span> and ensure Postgres is up.
        </p>
        <p className="text-xs text-[#806D63] max-w-md">{menuError}</p>
        <button
          onClick={() => void refreshMenu()}
          className="px-4 py-2 rounded-xl bg-[#3A2018] text-white text-xs font-bold"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#3A2018] tracking-tight flex items-center gap-2">
            Menu Catalog & Digital Recipe Book
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F5EDE4] text-[#806D63] font-mono border border-[#E9DED5]">
              {menuItems.length} items
            </span>
          </h1>
          <p className="text-xs text-[#806D63]">
            Manage culinary offerings, pricing, custom modifiers, and stock status
          </p>
          {menuError && (
            <p className="text-xs text-[#D9362B] mt-1">{menuError}</p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#3A2018] border border-[#E9DED5] text-xs font-semibold transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#806D63]" />
            <span>Add Category</span>
          </button>

          <button
            onClick={handleAddNew}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3A2018] hover:bg-[#4A2A20] text-white text-xs font-bold active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Add Menu Item</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative w-full md:w-72 md:ml-auto">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#806D63]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search menu items..."
          className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E9DED5] text-xs text-[#2B1A15] placeholder:text-[#806D63] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]"
        />
      </div>

      {/* Categories — ring on outer shell so image corners aren't clipped */}
      <div className="flex items-start gap-4 overflow-x-auto pb-3 pt-1 -mx-1 px-1">
        <button
          type="button"
          onClick={() => setActiveCategoryId("all")}
          className="flex flex-col items-center gap-2 w-[88px] shrink-0 group"
        >
          <span
            className={`p-0.5 rounded-[18px] transition-all ${
              activeCategoryId === "all"
                ? "ring-2 ring-[#3A2018] ring-offset-2 ring-offset-[#FFFCF7]"
                : ""
            }`}
          >
            <span
              className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xs font-black ${
                activeCategoryId === "all"
                  ? "bg-[#3A2018] text-white"
                  : "bg-[#F5EDE4] text-[#3A2018] border border-[#E9DED5] group-hover:border-[#D9A51C]/60"
              }`}
            >
              All
            </span>
          </span>
          <span
            className={`text-[11px] text-center leading-snug px-0.5 ${
              activeCategoryId === "all"
                ? "font-extrabold text-[#3A2018]"
                : "font-semibold text-[#806D63]"
            }`}
          >
            All ({menuItems.length})
          </span>
        </button>

        {categories.map((cat) => {
          const count = menuItems.filter((i) => i.category_id === cat.id).length;
          const isSelected = activeCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategoryId(cat.id)}
              className="flex flex-col items-center gap-2 w-[88px] shrink-0 group"
              title={`${cat.name} (${count})`}
            >
              <span
                className={`p-0.5 rounded-[18px] transition-all ${
                  isSelected
                    ? "ring-2 ring-[#3A2018] ring-offset-2 ring-offset-[#FFFCF7]"
                    : ""
                }`}
              >
                <span
                  className={`block w-16 h-16 rounded-2xl overflow-hidden bg-[#F5EDE4] ${
                    isSelected
                      ? ""
                      : "border border-[#E9DED5] group-hover:border-[#D9A51C]/60"
                  }`}
                >
                  {cat.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cat.image_url}
                      alt={cat.name}
                      className="block w-full h-full object-cover object-center"
                    />
                  ) : (
                    <span className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#806D63]">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </span>
              </span>
              <span
                className={`text-[11px] text-center leading-snug px-0.5 line-clamp-2 min-h-[2.4em] ${
                  isSelected
                    ? "font-extrabold text-[#3A2018]"
                    : "font-semibold text-[#806D63]"
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grid of Menu Item Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredItems.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-3xl border border-dashed border-[#E9DED5] text-[#806D63] text-xs">
            No items found matching the selected filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const category = categories.find((c) => c.id === item.category_id);
            const imageSrc = item.image_url || category?.image_url || "";
            return (
            <div
              key={item.id}
              className={`dashboard-card-interactive group flex flex-col justify-between overflow-hidden ${
                !item.is_available ? "opacity-75 grayscale-[20%]" : ""
              }`}
            >
              {/* Image & Tags Banner */}
              <div className="relative h-44 w-full bg-[#F5EDE4] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageSrc}
                  alt={item.name}
                  className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#3A2018]/60 via-transparent to-transparent"></div>

                {/* Top Badges — category logo chip + featured */}
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 max-w-[70%] pl-0.5 pr-2.5 py-0.5 rounded-full bg-white/95 text-[#2B1A15] font-bold border border-[#E9DED5] shadow-sm">
                    {category?.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={category.image_url}
                        alt=""
                        className="w-6 h-6 rounded-[8px] object-cover shrink-0"
                      />
                    ) : null}
                    <span className="text-[10px] truncate">
                      {item.category_name || category?.name}
                    </span>
                  </span>

                  {item.is_featured && (
                    <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-[#D9A51C] text-[#3A2018] font-black flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-3 h-3" />
                      Featured
                    </span>
                  )}
                </div>

                {/* Bottom Stock Indicator */}
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <span
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider backdrop-blur-md ${
                      item.is_available
                        ? "bg-[#4D8A35]/90 text-white"
                        : "bg-[#D9362B]/90 text-white"
                    }`}
                  >
                    {item.is_available ? "In Stock" : "86'd / Sold Out"}
                  </span>

                  <div className="flex items-center gap-1 text-[11px] text-white backdrop-blur-md bg-[#3A2018]/70 px-2 py-0.5 rounded-md font-mono">
                    <Clock className="w-3 h-3 text-[#D9A51C]" />
                    <span>{item.prep_time_minutes}m</span>
                  </div>
                </div>
              </div>

              {/* Content Body */}
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-[#2B1A15] text-base leading-snug group-hover:text-[#3A2018] transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#806D63] line-clamp-2 mt-1 leading-relaxed">
                    {item.description}
                  </p>

                  {/* Allergens tags */}
                  {item.allergens && item.allergens.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2.5">
                      {item.allergens.map((alg, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#F5EDE4] text-[#806D63] border border-[#E9DED5]"
                        >
                          {alg}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Modifiers count */}
                  {item.modifiers && item.modifiers.length > 0 && (
                    <div className="mt-2 text-[11px] text-[#806D63] flex items-center gap-1">
                      <Layers className="w-3 h-3 text-[#D9A51C]" />
                      <span>{item.modifiers.length} add-ons / modifiers</span>
                    </div>
                  )}
                </div>

                {/* Price and Stock Toggle Controls */}
                <div className="pt-3 border-t border-[#E9DED5] mt-3 flex items-center justify-between">
                  <span className="text-base font-black font-mono text-[#3A2018]">
                    {formatCurrency(item.price)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* 86'd toggle switch */}
                    <button
                      onClick={() => toggleItemAvailability(item.id)}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        item.is_available
                          ? "bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] border-[#E9DED5]"
                          : "bg-[#4D8A35]/15 text-[#4D8A35] border-[#4D8A35]/40"
                      }`}
                      title={
                        item.is_available
                          ? "Mark as 86'd (Sold Out)"
                          : "Mark as In Stock"
                      }
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors"
                      title="Edit Item"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => deleteMenuItem(item.id)}
                      className="p-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#D9362B]/10 text-[#806D63] hover:text-[#D9362B] transition-colors"
                      title="Delete Item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      {/* Modals */}
      <MenuItemModal
        isOpen={isItemModalOpen}
        onClose={() => setIsItemModalOpen(false)}
        editingItem={editingItem}
      />

      <CategoryModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
      />
    </div>
  );
}
