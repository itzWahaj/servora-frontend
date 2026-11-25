"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Crosshair, X } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  saveFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose?: () => void;
  onComplete: (prefs: FulfillmentPrefs) => void;
  /** When true, user must choose before dismissing (order entry). */
  required?: boolean;
};

function isRemote(url: string) {
  return /^https?:\/\//i.test(url);
}

export function FulfillmentGateModal({
  open,
  onClose,
  onComplete,
  required = false,
}: Props) {
  const { restaurant, links } = useTenantPublic();
  const [orderType, setOrderType] = useState<"pickup" | "delivery">("delivery");
  const [city, setCity] = useState("Faisalabad");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [coords, setCoords] = useState<{
    latitude: number | null;
    longitude: number | null;
  }>({ latitude: null, longitude: null });
  const [geoBusy, setGeoBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Location is not available on this device");
      return;
    }
    setGeoBusy(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setGeoBusy(false);
        if (!line1.trim()) {
          setLine1("Near my current location");
        }
      },
      () => {
        setGeoBusy(false);
        setError("Could not read your location");
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const submit = () => {
    setError("");
    if (orderType === "delivery") {
      if (line1.trim().length < 5) {
        setError("Enter a street address for delivery");
        return;
      }
      if (!city.trim()) {
        setError("Enter your city");
        return;
      }
    }
    const prefs: FulfillmentPrefs = {
      orderType,
      city: city.trim() || "Faisalabad",
      address_line_1:
        orderType === "delivery"
          ? line1.trim()
          : links.address || `Pickup at ${restaurant.name}`,
      address_line_2: orderType === "delivery" ? line2.trim() || undefined : undefined,
      latitude: orderType === "delivery" ? coords.latitude : null,
      longitude: orderType === "delivery" ? coords.longitude : null,
    };
    saveFulfillmentPrefs(restaurant.id, prefs);
    onComplete(prefs);
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center overflow-x-hidden sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-[#1A100C]/70 backdrop-blur-sm"
        onClick={() => {
          if (!required && onClose) onClose();
        }}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fulfillment-title"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden overflow-x-hidden rounded-t-3xl border border-[#E9DED5] bg-white shadow-2xl sm:rounded-3xl"
      >
        {!required && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}

        <div className="overflow-y-auto px-6 pt-8 pb-6">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#D9A51C] bg-[#FFFCF7] p-1">
            {isRemote(links.logoUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={links.logoUrl}
                alt=""
                className="h-full w-full object-contain"
              />
            ) : (
              <Image
                src={links.logoUrl}
                alt=""
                width={64}
                height={64}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          <h2
            id="fulfillment-title"
            className="text-center font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
          >
            How do you want it?
          </h2>
          <p className="mt-1 text-center text-sm text-[#806D63]">
            Choose pickup or delivery to start.
          </p>

          <p className="mt-6 text-center text-sm font-semibold text-[#3A2018]">
            Select your order type
          </p>
          <div className="mt-3 flex gap-2 rounded-2xl bg-[#F5EDE4] p-1">
            {(["delivery", "pickup"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setOrderType(t)}
                className={cn(
                  "flex-1 rounded-xl py-2.5 text-sm font-bold capitalize transition",
                  orderType === t
                    ? "bg-[#D9A51C] text-[#1A100C] shadow-sm"
                    : "text-[#3A2018]"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          {orderType === "delivery" ? (
            <div className="mt-5 space-y-3">
              <p className="text-center text-sm font-semibold text-[#3A2018]">
                Please select your location
              </p>
              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={geoBusy}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-semibold text-[#3A2018] disabled:opacity-60"
              >
                <Crosshair className="h-4 w-4" />
                {geoBusy ? "Finding you…" : "Use current location"}
              </button>
              <label className="block text-xs font-semibold text-[#3A2018]">
                City / region
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#D9A51C]"
                  placeholder="Faisalabad"
                />
              </label>
              <label className="block text-xs font-semibold text-[#3A2018]">
                Street address
                <input
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#D9A51C]"
                  placeholder="House / street"
                />
              </label>
              <label className="block text-xs font-semibold text-[#3A2018]">
                Area / landmark (optional)
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#D9A51C]"
                  placeholder="Near…"
                />
              </label>
            </div>
          ) : (
            <p className="mt-5 rounded-2xl bg-[#F5EDE4] px-4 py-3 text-center text-sm text-[#3A2018]">
              Pickup at {links.address || restaurant.name}
            </p>
          )}

          {error ? (
            <p className="mt-3 rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
              {error}
            </p>
          ) : null}

          <button
            type="button"
            onClick={submit}
            className="mt-6 flex w-full items-center justify-center rounded-full bg-[#D9A51C] px-5 py-3.5 text-sm font-bold text-[#1A100C]"
          >
            Continue
          </button>
        </div>
      </motion.div>
    </div>
  );
}
