"use client";

import React, { useState } from "react";
import { X } from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { ImageUploadField } from "./ImageUploadField";

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CategoryModal({ isOpen, onClose }: CategoryModalProps) {
  const { addCategory } = useRestaurant();
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");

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
    <AnimatedModal
      open={isOpen}
      onClose={onClose}
      zIndexClassName="z-50"
      panelClassName="max-w-md border border-[#E9DED5] bg-white"
      labelledBy="category-modal-title"
    >
      <div className="flex items-center justify-between border-b border-[#E9DED5] p-5">
        <h2
          id="category-modal-title"
          className="text-base font-bold text-[#3A2018]"
        >
          Add Menu Category
        </h2>
        <button
          onClick={onClose}
          className="rounded-lg bg-[#F5EDE4] p-1.5 text-[#806D63] transition hover:bg-[#E9DED5] hover:text-[#3A2018] active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2B1A15]">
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

        <ImageUploadField
          label="Cover image"
          value={imageUrl}
          onChange={setImageUrl}
          folder="categories"
          inputClass={inputClass}
        />

        <div className="flex justify-end gap-2 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2 text-xs font-semibold text-[#806D63] hover:text-[#3A2018]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#3A2018] px-5 py-2 text-xs font-bold text-white hover:bg-[#4A2A20] active:scale-95"
          >
            Add Category
          </button>
        </div>
      </form>
    </AnimatedModal>
  );
}
