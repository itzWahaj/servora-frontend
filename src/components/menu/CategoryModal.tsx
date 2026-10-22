"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useRestaurant } from "@/lib/store";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CategoryModal({ isOpen, onClose }: CategoryModalProps) {
  const { addCategory } = useRestaurant();
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const slug = name.toLowerCase().replace(/\s+/g, "-");
    addCategory({
      name,
      slug,
      image_url:
        imageUrl ||
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80",
      sort_order: 10,
      is_active: true,
    });

    setName("");
    setImageUrl("");
    onClose();
  };

  const inputClass =
    "w-full px-3.5 py-2 rounded-xl bg-white border border-[#E9DED5] text-sm text-[#2B1A15] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="bg-white border border-[#E9DED5] rounded-3xl max-w-md w-full shadow-lg overflow-hidden">
        <div className="p-5 border-b border-[#E9DED5] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#3A2018]">Add Menu Category</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Gourmet Tacos"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
              Cover Image URL
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className={inputClass}
            />
          </div>

          <div className="pt-3 flex justify-end gap-2">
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
              Add Category
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
