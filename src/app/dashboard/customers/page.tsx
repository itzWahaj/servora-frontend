"use client";

import React, { useState } from "react";
import {
  Search,
  Phone,
  Mail,
  MapPin,
  ShoppingBag,
  Sparkles,
  Heart,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { OverflowScroller } from "@/components/ui/overflow-scroller";

export default function CustomersPage() {
  const { customers } = useRestaurant();
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.phone.includes(searchQuery) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTierColor = (tier: string) => {
    switch (tier.toLowerCase()) {
      case "vip gold":
      case "platinum":
        return "bg-[#D9A51C]/15 text-[#3A2018] border-[#D9A51C]/40";
      case "silver":
        return "bg-[#F5EDE4] text-[#806D63] border-[#E9DED5]";
      default:
        return "bg-[#F5EDE4] text-[#806D63] border-[#E9DED5]";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#3A2018] tracking-tight flex items-center gap-2">
            Customer Directory & Loyalty Profiles
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#F5EDE4] text-[#806D63] font-mono border border-[#E9DED5]">
              {customers.length} registered
            </span>
          </h1>
          <p className="text-xs text-[#806D63]">
            Live loyalty points, lifetime spend, and favourite dishes from
            Django
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#806D63]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer name or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E9DED5] text-xs text-[#2B1A15] placeholder:text-[#806D63] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]"
          />
        </div>
      </div>

      <div className="dashboard-card overflow-hidden">
        <OverflowScroller>
          <table className="w-full min-w-[960px] text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E9DED5] bg-[#F5EDE4] text-xs font-bold uppercase tracking-wider text-[#806D63]">
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Contact Details</th>
                <th className="px-5 py-3.5">Loyalty Tier</th>
                <th className="px-5 py-3.5">Points</th>
                <th className="px-5 py-3.5">Orders</th>
                <th className="px-5 py-3.5">Lifetime Spend</th>
                <th className="px-5 py-3.5">Favorite Dish</th>
                <th className="px-5 py-3.5">Saved</th>
                <th className="px-5 py-3.5">Last Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9DED5] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-12 text-center text-xs text-[#806D63]"
                  >
                    No customers yet. They appear here after mobile sign-ups
                    and orders sync from the API.
                  </td>
                </tr>
              ) : (
                filtered.map((customer) => (
                  <tr
                    key={customer.id}
                    className="hover:bg-[#FFFCF7] transition-colors"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#3A2018] flex items-center justify-center font-bold text-white text-xs">
                          {(customer.name || "??").slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-[#2B1A15]">
                            {customer.name}
                          </p>
                          <p className="text-xs text-[#806D63] truncate max-w-xs flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#806D63]" />
                            {customer.address || "No address on file"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs text-[#2B1A15] font-mono flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#D9A51C]" />
                        {customer.phone || "—"}
                      </p>
                      <p className="text-xs text-[#806D63] flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3.5 h-3.5 text-[#806D63]" />
                        {customer.email}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${getTierColor(
                          customer.tier
                        )}`}
                      >
                        {customer.tier}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#3A2018]">
                        <Sparkles className="w-3.5 h-3.5 text-[#D9A51C]" />
                        {customer.loyalty_points ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B1A15]">
                        <ShoppingBag className="w-3.5 h-3.5 text-[#806D63]" />
                        <span>{customer.orders_count} orders</span>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-mono font-bold text-[#3A2018] text-sm">
                      {formatCurrency(customer.lifetime_spend)}
                    </td>

                    <td className="px-5 py-4 text-xs font-semibold text-[#2B1A15]">
                      {customer.favorite_item}
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-xs text-[#806D63] font-semibold">
                        <Heart className="w-3.5 h-3.5 text-[#D9362B]" />
                        {customer.favorites_count ?? 0}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-xs text-[#806D63] font-mono">
                      {customer.last_order}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </OverflowScroller>
      </div>
    </div>
  );
}
