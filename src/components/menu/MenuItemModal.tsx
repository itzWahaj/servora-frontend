"use client";

import React, { useState, useEffect } from "react";
import { X, Plus, Trash2 } from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { MenuItem, ItemModifier } from "@/types";

interface MenuItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingItem?: MenuItem | null;
}

export function MenuItemModal({
  isOpen,
  onClose,
  editingItem,
}: MenuItemModalProps) {
  const { categories, addMenuItem, updateMenuItem } = useRestaurant();

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState<number>(1000);
  const [prepTime, setPrepTime] = useState<number>(15);
  const [imageUrl, setImageUrl] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);
  const [modifiers, setModifiers] = useState<ItemModifier[]>([]);

  // Modifier form input
  const [modGroup, setModGroup] = useState("");
  const [modName, setModName] = useState("");
  const [modPrice, setModPrice] = useState<number>(0);

  const availableAllergens = ["Gluten", "Dairy", "Nuts", "Egg", "Soy", "Seafood"];

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setCategoryId(editingItem.category_id);
      setDescription(editingItem.description);
      setPrice(editingItem.price);
      setPrepTime(editingItem.prep_time_minutes);
      setImageUrl(editingItem.image_url);
      setIsFeatured(editingItem.is_featured);
      setIsAvailable(editingItem.is_available);
      setSelectedAllergens(editingItem.allergens || []);
      setModifiers(editingItem.modifiers || []);
    } else {
      setName("");
      setCategoryId(categories[0]?.id || 1);
      setDescription("");
      setPrice(950);
      setPrepTime(15);
      setImageUrl(
        "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=80"
      );
      setIsFeatured(false);
      setIsAvailable(true);
      setSelectedAllergens([]);
      setModifiers([]);
    }
  }, [editingItem, categories, isOpen]);

  if (!isOpen) return null;

  const handleAddModifier = () => {
    if (!modName) return;
    const newMod: ItemModifier = {
      id: Date.now(),
      group_name: modGroup || "Options",
      name: modName,
      price_adjustment: modPrice,
      is_default: false,
      sort_order: modifiers.length + 1,
    };
    setModifiers([...modifiers, newMod]);
    setModName("");
    setModPrice(0);
  };

  const handleRemoveModifier = (id: number) => {
    setModifiers(modifiers.filter((m) => m.id !== id));
  };

  const handleToggleAllergen = (item: string) => {
    if (selectedAllergens.includes(item)) {
      setSelectedAllergens(selectedAllergens.filter((a) => a !== item));
    } else {
      setSelectedAllergens([...selectedAllergens, item]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);

    const itemData = {
      name,
      category_id: categoryId,
      category_name: cat?.name || "Specials",
      description,
      price: Number(price),
      prep_time_minutes: Number(prepTime),
      image_url:
        imageUrl ||
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
      is_available: isAvailable,
      is_featured: isFeatured,
      sort_order: 1,
      allergens: selectedAllergens,
      tags: isFeatured ? ["Featured"] : [],
      modifiers,
    };

    if (editingItem) {
      updateMenuItem(editingItem.id, itemData);
    } else {
      addMenuItem(itemData);
    }

    onClose();
  };

  const inputClass =
    "w-full px-3.5 py-2 rounded-xl bg-white border border-[#E9DED5] text-sm text-[#2B1A15] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-[#E9DED5] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-lg overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-[#E9DED5] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#3A2018]">
              {editingItem ? "Edit Menu Item" : "Create New Menu Item"}
            </h2>
            <p className="text-xs text-[#806D63]">
              Configure item pricing, preparation time, and optional modifiers
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
                Item Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Loaded Fries"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className={inputClass}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Crispy fries loaded with cheese, chicken, and house sauces..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
                Price (PKR) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
                Prep Time (Minutes)
              </label>
              <input
                type="number"
                min={1}
                value={prepTime}
                onChange={(e) => setPrepTime(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="flex flex-col justify-end space-y-2 pb-1">
              <label className="flex items-center gap-2 text-xs text-[#2B1A15] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="rounded accent-[#3A2018] focus:ring-0"
                />
                <span>Featured on Home</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#2B1A15] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="rounded accent-[#3A2018] focus:ring-0"
                />
                <span>Currently Available (In Stock)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
              Image URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className={`flex-1 ${inputClass}`}
              />
            </div>
          </div>

          {/* Allergens selector */}
          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1.5">
              Allergens
            </label>
            <div className="flex flex-wrap gap-2">
              {availableAllergens.map((alg) => {
                const isSelected = selectedAllergens.includes(alg);
                return (
                  <button
                    key={alg}
                    type="button"
                    onClick={() => handleToggleAllergen(alg)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                      isSelected
                        ? "bg-[#D9A51C]/15 text-[#3A2018] border-[#D9A51C]/40"
                        : "bg-[#F5EDE4] text-[#806D63] border-[#E9DED5]"
                    }`}
                  >
                    {alg}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modifiers Manager */}
          <div className="pt-2 border-t border-[#E9DED5]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-[#806D63] uppercase tracking-wider">
                Modifiers & Add-ons ({modifiers.length})
              </label>
            </div>

            {/* List existing */}
            {modifiers.length > 0 && (
              <div className="space-y-1.5 mb-3">
                {modifiers.map((mod) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#FFFCF7] border border-[#E9DED5] text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#2B1A15]">
                        {mod.name}
                      </span>
                      <span className="text-[#806D63] ml-2">
                        ({mod.group_name})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-[#3A2018]">
                        +{mod.price_adjustment} PKR
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveModifier(mod.id)}
                        className="text-[#806D63] hover:text-[#D9362B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add new modifier */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Group (e.g. Size, Flavor)"
                value={modGroup}
                onChange={(e) => setModGroup(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E9DED5] text-xs text-[#2B1A15]"
              />
              <input
                type="text"
                placeholder="Name (e.g. Large)"
                value={modName}
                onChange={(e) => setModName(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#E9DED5] text-xs text-[#2B1A15]"
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  placeholder="+ Price"
                  value={modPrice || ""}
                  onChange={(e) => setModPrice(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-white border border-[#E9DED5] text-xs font-mono text-[#2B1A15]"
                />
                <button
                  type="button"
                  onClick={handleAddModifier}
                  className="px-3 py-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#3A2018] text-xs font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E9DED5] flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-[#806D63] hover:text-[#3A2018]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3A2018] hover:bg-[#4A2A20] text-white text-xs font-bold"
            >
              {editingItem ? "Save Changes" : "Create Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
