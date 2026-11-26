"use client";

import React, { useState } from "react";
import { Plus, Search, FolderPlus } from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { MenuItemModal } from "@/components/menu/MenuItemModal";
import { CategoryModal } from "@/components/menu/CategoryModal";
import { MenuItemCard } from "@/components/menu/MenuItemCard";
import { MenuItemPreviewModal } from "@/components/menu/MenuItemPreviewModal";
import { CategoryRail } from "@/components/menu/CategoryRail";
import { MenuItem } from "@/types";

export default function MenuPage() {
  const {
    categories,
    menuItems,
    menuLoading,
    menuError,
    refreshMenu,
    toggleItemAvailability,
    updateMenuItem,
    deleteMenuItem,
  } = useRestaurant();

  const [activeCategoryId, setActiveCategoryId] = useState<number | "all">(
    "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [previewItem, setPreviewItem] = useState<MenuItem | null>(null);

  const filteredItems = menuItems.filter((item) => {
    const itemCat = Number(
      item.category_id ??
        (item as MenuItem & { category?: number }).category ??
        0
    );
    const matchesCategory =
      activeCategoryId === "all" || itemCat === Number(activeCategoryId);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      (item.description || "").toLowerCase().includes(q) ||
      (item.category_name || "").toLowerCase().includes(q);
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
          Could not load menu. Start Django on the live API and try again.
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#3A2018] tracking-tight flex items-center gap-2">
            Menu Catalog & Digital Recipe Book
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F5EDE4] text-[#806D63] font-mono border border-[#E9DED5]">
              {menuItems.length} items
            </span>
          </h1>
          <p className="text-xs text-[#806D63]">
            Preview the public page, 86 stock, feature items, and edit without leaving
            the grid
          </p>
          {menuError ? (
            <p className="text-xs text-[#D9362B] mt-1">{menuError}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsCategoryModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#3A2018] border border-[#E9DED5] text-xs font-semibold transition-colors active:scale-95"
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

      <CategoryRail
        categories={categories}
        menuItems={menuItems}
        activeCategoryId={activeCategoryId}
        onSelect={setActiveCategoryId}
      />

      <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredItems.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-3xl border border-dashed border-[#E9DED5] text-[#806D63] text-xs">
            No items found matching the selected filter.
          </div>
        ) : (
          filteredItems.map((item) => {
            const itemCat = Number(
              item.category_id ??
                (item as MenuItem & { category?: number }).category ??
                0
            );
            const category = categories.find((c) => Number(c.id) === itemCat);
            return (
              <MenuItemCard
                key={item.id}
                item={item}
                category={category}
                selected={previewItem?.id === item.id}
                onPreview={setPreviewItem}
                onEdit={handleEdit}
                onToggleAvailability={toggleItemAvailability}
                onToggleFeatured={(id, next) =>
                  updateMenuItem(id, { is_featured: next })
                }
                onDelete={deleteMenuItem}
              />
            );
          })
        )}
      </div>

      <MenuItemPreviewModal
        open={Boolean(previewItem)}
        item={previewItem}
        category={
          previewItem
            ? categories.find((c) => c.id === previewItem.category_id)
            : undefined
        }
        onClose={() => setPreviewItem(null)}
        onEdit={handleEdit}
      />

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
