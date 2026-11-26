"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { Crosshair, X } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  saveFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";
import {
  cityFromAddress,
  isPinNearDeliveryCity,
  isPostcode,
  reverseGeocode,
  roundCoord,
  sanitizeCity,
} from "@/lib/reverse-geocode";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose?: () => void;
  onComplete: (prefs: FulfillmentPrefs) => void;
  /** Stay on the landing page. Prefs are passed only when already valid; otherwise null. */
  onBrowseLanding?: (prefs: FulfillmentPrefs | null) => void;
  /** When true, user must choose before dismissing (order entry). */
  required?: boolean;
  /** Request browser geolocation as soon as the modal opens. */
  autoLocate?: boolean;
};

function isRemote(url: string) {
  return /^https?:\/\//i.test(url);
}

const field =
  "mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2 text-sm outline-none focus:border-[#D9A51C]";

function geoErrorMessage(err: GeolocationPositionError) {
  if (err.code === err.PERMISSION_DENIED) {
    return "Location permission is blocked — allow it in the browser, or enter your address";
  }
  if (err.code === err.TIMEOUT) {
    return "Location timed out — try again or enter your address";
  }
  return "Could not read your location — allow access or enter the address";
}

export function FulfillmentGateModal({
  open,
  onClose,
  onComplete,
  onBrowseLanding,
  required = false,
  autoLocate = false,
}: Props) {
  const { restaurant, links } = useTenantPublic();
  /** Hint from restaurant address only — do not auto-fill the City field. */
  const suggestedCity = cityFromAddress(links.address);
  const [orderType, setOrderType] = useState<"pickup" | "delivery">("delivery");
  const [city, setCity] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [coords, setCoords] = useState<{
    latitude: number | null;
    longitude: number | null;
  }>({ latitude: null, longitude: null });
  const [approximate, setApproximate] = useState(false);
  const [geoBusy, setGeoBusy] = useState(false);
  const [error, setError] = useState("");
  const autoLocateTried = useRef(false);
  const aliveRef = useRef(true);
  const suggestedCityRef = useRef(suggestedCity);
  const locateGen = useRef(0);

  useEffect(() => {
    suggestedCityRef.current = suggestedCity;
  }, [suggestedCity]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      locateGen.current += 1;
    };
  }, []);

  const requestCurrentLocation = (opts?: {
    highAccuracy?: boolean;
    /** Soft auto-locate: no red error if the browser blocks or times out. */
    quiet?: boolean;
    /** Internal: already retried once. */
    retried?: boolean;
  }) => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      if (!opts?.quiet) {
        setError("Location is not available on this device");
      }
      setGeoBusy(false);
      return;
    }

    const gen = ++locateGen.current;
    const highAccuracy = opts?.highAccuracy ?? true;
    const timeoutMs = highAccuracy ? 14000 : 8000;

    setGeoBusy(true);
    if (!opts?.quiet) setError("");

    const hardTimer = window.setTimeout(() => {
      if (!aliveRef.current || locateGen.current !== gen) return;
      setGeoBusy(false);
      if (!opts?.quiet) {
        setError("Location timed out — try again or enter your address");
      }
    }, timeoutMs + 1200);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        window.clearTimeout(hardTimer);
        if (!aliveRef.current || locateGen.current !== gen) return;

        const latitude = roundCoord(pos.coords.latitude);
        const longitude = roundCoord(pos.coords.longitude);
        if (latitude == null || longitude == null) {
          setGeoBusy(false);
          if (!opts?.quiet) setError("Could not read GPS coordinates");
          return;
        }

        const cityFallback = suggestedCityRef.current;
        const near = isPinNearDeliveryCity(
          latitude,
          longitude,
          cityFallback,
          pos.coords.accuracy
        );
        if (!near.ok) {
          setCoords({ latitude, longitude });
          setGeoBusy(false);
          setApproximate(true);
          setError(
            near.reason ||
              "Pin looks far from the delivery city — enter your street address"
          );
          return;
        }

        setCoords({ latitude, longitude });

        void (async () => {
          try {
            const place = await reverseGeocode(
              latitude,
              longitude,
              cityFallback
            );
            if (!aliveRef.current || locateGen.current !== gen) return;
            setCoords({
              latitude: place.latitude,
              longitude: place.longitude,
            });
            setCity(sanitizeCity(place.city, cityFallback));
            setLine1(place.address_line_1);
            setLine2(place.address_line_2);
            setApproximate(place.approximate);
            if (place.approximate) {
              setError(
                "Approximate address from your pin — edit street if needed"
              );
            } else {
              setError("");
            }
          } catch {
            if (!aliveRef.current || locateGen.current !== gen) return;
            setCity(cityFallback);
            setLine1(`Near ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
            setLine2("");
            setApproximate(true);
            setError("Pinned your GPS — enter street / area if needed");
          } finally {
            if (aliveRef.current && locateGen.current === gen) {
              setGeoBusy(false);
            }
          }
        })();
      },
      (err) => {
        window.clearTimeout(hardTimer);
        if (!aliveRef.current || locateGen.current !== gen) return;

        // Desktop often fails high-accuracy first — one quiet retry with coarse GPS
        if (
          highAccuracy &&
          !opts?.retried &&
          (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE)
        ) {
          requestCurrentLocation({
            highAccuracy: false,
            quiet: opts?.quiet,
            retried: true,
          });
          return;
        }

        setGeoBusy(false);
        if (!opts?.quiet) setError(geoErrorMessage(err));
      },
      {
        enableHighAccuracy: highAccuracy,
        timeout: timeoutMs,
        maximumAge: highAccuracy ? 15_000 : 60_000,
      }
    );
  };

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const scrollbarGap = Math.max(0, window.innerWidth - html.clientWidth);

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      autoLocateTried.current = false;
      locateGen.current += 1;
      setGeoBusy(false);
      return;
    }
    if (!autoLocate || autoLocateTried.current) return;
    if (orderType !== "delivery") return;
    autoLocateTried.current = true;
    const id = window.setTimeout(() => {
      if (aliveRef.current) {
        requestCurrentLocation({ highAccuracy: true, quiet: true });
      }
    }, 280);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open for delivery
  }, [open, autoLocate, orderType]);

  if (!open) return null;

  const buildPrefs = (opts?: { requireAddress?: boolean }): FulfillmentPrefs | null => {
    const requireAddress = opts?.requireAddress !== false;
    setError("");
    if (orderType === "delivery" && requireAddress) {
      if (line1.trim().length < 5) {
        setError("Enter a street address for delivery");
        return null;
      }
      if (!city.trim()) {
        setError("Enter your city");
        return null;
      }
      if (isPostcode(city)) {
        setError("City cannot be a postal code");
        return null;
      }
      const safeCity = sanitizeCity(city, suggestedCity);
      if (!safeCity.trim()) {
        setError("Enter your city");
        return null;
      }
    }
    const deliveryCity = sanitizeCity(city, suggestedCity);
    return {
      orderType,
      city:
        orderType === "delivery"
          ? deliveryCity || suggestedCity || ""
          : suggestedCity || deliveryCity || "",
      address_line_1:
        orderType === "delivery"
          ? line1.trim() || "Browsing"
          : links.address || `Pickup at ${restaurant.name}`,
      address_line_2:
        orderType === "delivery" ? line2.trim() || undefined : undefined,
      latitude: orderType === "delivery" ? coords.latitude : null,
      longitude: orderType === "delivery" ? coords.longitude : null,
    };
  };

  const submit = () => {
    const prefs = buildPrefs({ requireAddress: true });
    if (!prefs) return;
    saveFulfillmentPrefs(restaurant.id, prefs);
    onComplete(prefs);
  };

  /** Browse landing: never block on address validation. */
  const browseLanding = () => {
    setError("");
    const filledEnough =
      orderType === "pickup" ||
      (line1.trim().length >= 5 &&
        sanitizeCity(city, suggestedCity).trim().length > 0);
    if (filledEnough) {
      const prefs = buildPrefs({ requireAddress: orderType === "delivery" });
      if (prefs) {
        saveFulfillmentPrefs(restaurant.id, prefs);
        onBrowseLanding?.(prefs);
        return;
      }
    }
    // Just close — don’t invent an address or show validation errors
    onBrowseLanding?.(null);
  };

  const showError = Boolean(error) && orderType === "delivery";

  return (
    <div className="fixed inset-0 z-[95] flex cursor-auto items-center justify-center overflow-hidden p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 cursor-auto bg-[#1A100C]/45 backdrop-blur-md supports-[backdrop-filter]:bg-[#1A100C]/35"
        onClick={() => {
          if (!required && onClose) onClose();
        }}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="fulfillment-title"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative z-10 w-full max-w-sm cursor-auto overflow-hidden rounded-3xl border border-[#E9DED5] bg-white px-5 pt-6 pb-5 shadow-2xl"
      >
        {!required && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 z-10 rounded-full border border-[#E9DED5] bg-white p-1.5 text-[#2B1A15]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-[#D9A51C] bg-[#FFFCF7] p-0.5">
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
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        <h2
          id="fulfillment-title"
          className="text-center font-[family-name:var(--font-display)] text-lg font-bold text-[#2B1A15]"
        >
          How do you want it?
        </h2>
        <p className="mt-0.5 text-center text-xs text-[#806D63]">
          Choose pickup or delivery to start.
        </p>

        <div className="mt-4 flex gap-1.5 rounded-2xl bg-[#F5EDE4] p-1">
          {(["delivery", "pickup"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setOrderType(t);
                setError("");
                if (t === "pickup") {
                  locateGen.current += 1;
                  setGeoBusy(false);
                }
              }}
              className={cn(
                "flex-1 rounded-xl py-2 text-sm font-bold capitalize transition",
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
          <div className="mt-3 space-y-2">
            <button
              type="button"
              onClick={() =>
                requestCurrentLocation({ highAccuracy: true, quiet: false })
              }
              disabled={geoBusy}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2 text-xs font-semibold text-[#3A2018] disabled:opacity-60"
            >
              <Crosshair
                className={cn("h-3.5 w-3.5", geoBusy && "animate-pulse")}
              />
              {geoBusy ? "Finding you…" : "Use current location"}
            </button>
            {coords.latitude != null && coords.longitude != null ? (
              <p className="text-center text-[10px] font-medium text-[#806D63]">
                Pin {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
                {approximate ? " · approximate" : ""}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[11px] font-semibold text-[#3A2018]">
                City
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={field}
                  placeholder={suggestedCity || "Your city"}
                  autoComplete="address-level2"
                />
              </label>
              <label className="block text-[11px] font-semibold text-[#3A2018]">
                Area
                <input
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className={field}
                  placeholder="Optional"
                />
              </label>
            </div>
            <label className="block text-[11px] font-semibold text-[#3A2018]">
              Street address
              <input
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                className={field}
                placeholder="House / street"
              />
            </label>
          </div>
        ) : (
          <p className="mt-3 rounded-2xl bg-[#F5EDE4] px-3 py-2.5 text-center text-xs text-[#3A2018]">
            Pickup at {links.address || restaurant.name}
          </p>
        )}

        {showError ? (
          <p className="mt-2 rounded-xl bg-[#D9362B]/10 px-3 py-1.5 text-[11px] font-medium text-[#D9362B]">
            {error}
          </p>
        ) : null}

        <button
          type="button"
          onClick={submit}
          className="mt-4 flex w-full items-center justify-center rounded-full bg-[#D9A51C] px-5 py-3 text-sm font-bold text-[#1A100C]"
        >
          Continue to menu
        </button>
        {onBrowseLanding ? (
          <button
            type="button"
            onClick={browseLanding}
            className="mt-2 flex w-full items-center justify-center rounded-full px-4 py-2 text-xs font-semibold text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#2B1A15]"
          >
            Browse the landing page
          </button>
        ) : null}
      </motion.div>
    </div>
  );
}
