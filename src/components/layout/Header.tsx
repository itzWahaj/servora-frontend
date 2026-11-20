"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Radio,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export function Header({ title, subtitle }: HeaderProps) {
  const { wsStatus, orders, restaurant, user } = useRestaurant();
  const resolvedTitle =
    title ||
    (user?.isPlatformAdmin
      ? "Platform Console"
      : restaurant.name
        ? `${restaurant.name} — Operations`
        : "Operations Dashboard");
  const [timeStr, setTimeStr] = useState<string>("");
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const pendingCount = orders.filter((o) => o.status === "pending").length;
  const isPlatform = Boolean(user?.isPlatformAdmin);
  const feedStatus = isPlatform ? "connected" : wsStatus;
  const feedLabel = isPlatform ? "Platform" : "Feed";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E9DED5] bg-white/95 px-6 shadow-sm backdrop-blur-md">
      <div className="flex items-center gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#3A2018]">
            {resolvedTitle}
            {!isPlatform && pendingCount > 0 && (
              <span className="animate-in fade-in zoom-in-95 rounded-full border border-[#D9A51C]/40 bg-[#D9A51C]/15 px-2 py-0.5 text-xs font-medium text-[#3A2018] duration-200">
                {pendingCount} waiting action
              </span>
            )}
          </h2>
          {subtitle && <p className="text-xs text-[#806D63]">{subtitle}</p>}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Real-time Clock */}
        <div className="hidden items-center gap-2 rounded-lg border border-[#E9DED5] bg-[#F5EDE4] px-3 py-1.5 font-mono text-xs text-[#2B1A15] transition hover:border-[#D9A51C]/35 md:flex">
          <span className="h-2 w-2 animate-ping rounded-full bg-[#4D8A35]"></span>
          <span>{timeStr || "12:00:00 PM"}</span>
        </div>

        {/* Live WebSocket Status Pill */}
        <div
          className={`hidden items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition sm:flex ${
            feedStatus === "offline"
              ? "border-[#D9362B]/45 bg-[#D9362B]/10 text-[#D9362B] shadow-[0_0_0_1px_rgba(217,54,43,0.12)]"
              : feedStatus === "connecting"
                ? "border-[#D9A51C]/50 bg-[#D9A51C]/12 text-[#3A2018]"
                : "border-[#E9DED5] bg-[#F5EDE4] text-[#2B1A15] hover:border-[#D9A51C]/35"
          }`}
          title={
            isPlatform
              ? "Platform console — no restaurant kitchen feed"
              : "Realtime sync with Django Channels WebSocket"
          }
        >
          <Radio
            className={`h-3.5 w-3.5 ${
              feedStatus === "offline"
                ? "animate-pulse text-[#D9362B]"
                : feedStatus === "connecting"
                  ? "animate-pulse text-[#D9A51C]"
                  : "animate-pulse text-[#4D8A35]"
            }`}
          />
          <span
            className={
              feedStatus === "offline" ? "text-[#D9362B]/80" : "text-[#806D63]"
            }
          >
            {feedLabel}:
          </span>
          <span
            className={`font-semibold capitalize ${
              feedStatus === "offline"
                ? "text-[#D9362B]"
                : feedStatus === "connecting"
                  ? "text-[#B8860B]"
                  : "text-[#4D8A35]"
            }`}
          >
            {isPlatform ? "Online" : feedStatus}
          </span>
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="dashboard-btn relative rounded-lg border border-[#E9DED5] bg-[#F5EDE4] p-2 text-[#806D63] hover:border-[#D9A51C]/50 hover:text-[#3A2018]"
          >
            <Bell className="w-4 h-4" />
            {pendingCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D9362B] text-white text-[10px] font-black flex items-center justify-center animate-bounce">
                {pendingCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-[#E9DED5] shadow-lg p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-[#E9DED5]">
                <span className="text-xs font-bold text-[#2B1A15]">
                  Live Notifications
                </span>
                <span className="text-[10px] text-[#806D63]">
                  {orders.length} total orders
                </span>
              </div>
              <div className="divide-y divide-[#E9DED5] max-h-64 overflow-y-auto mt-2">
                {orders.slice(0, 4).map((order) => (
                  <div key={order.id} className="py-2.5 flex items-start gap-2.5">
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-[#D9A51C]"></div>
                    <div className="flex-1 text-xs">
                      <p className="font-semibold text-[#2B1A15]">
                        {order.order_number} &bull;{" "}
                        {order.customer?.name || "Guest"}
                      </p>
                      <p className="text-[11px] text-[#806D63]">
                        Rs. {order.total} &bull; {order.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
