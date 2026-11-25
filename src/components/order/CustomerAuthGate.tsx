"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import {
  customerGuestCheckout,
  customerLogin,
  customerLoginWithGoogle,
  customerRegister,
  fetchCustomerMe,
  type CustomerProfile,
} from "@/lib/customer-order-api";
import {
  isGoogleSignInConfigured,
  mountGoogleSignInButton,
} from "@/lib/google-sign-in";
import type { FulfillmentPrefs } from "@/lib/fulfillment-prefs";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";

type Mode = "guest" | "login" | "register";

export type AuthIntent = "checkout" | "account";

type Props = {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (profile: CustomerProfile) => void;
  restaurantName: string;
  restaurantId: number;
  fulfillment: FulfillmentPrefs | null;
  pickupAddressFallback: string;
  /** checkout → Guest first; account → Sign in first */
  intent?: AuthIntent;
};

const field =
  "mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20";

export function CustomerAuthGate({
  open,
  onClose,
  onAuthenticated,
  restaurantName,
  restaurantId,
  fulfillment,
  pickupAddressFallback,
  intent = "checkout",
}: Props) {
  const [mode, setMode] = useState<Mode>(
    intent === "account" ? "login" : "guest"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const onAuthenticatedRef = useRef(onAuthenticated);
  const onCloseRef = useRef(onClose);
  const googleConfigured = isGoogleSignInConfigured();

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
    onCloseRef.current = onClose;
  }, [onAuthenticated, onClose]);

  useEffect(() => {
    if (!open) return;
    setMode(intent === "account" ? "login" : "guest");
    setError("");
  }, [open, intent]);

  useEffect(() => {
    if (!open || !googleConfigured || mode === "guest") return;
    const el = googleBtnRef.current;
    if (!el) return;
    let cancelled = false;

    void mountGoogleSignInButton(el, (idToken) => {
      if (cancelled) return;
      void (async () => {
        setError("");
        setBusy(true);
        try {
          await customerLoginWithGoogle({ idToken, restaurantId });
          const me = await fetchCustomerMe();
          onAuthenticatedRef.current(me);
          onCloseRef.current();
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Google sign-in failed"
          );
        } finally {
          setBusy(false);
        }
      })();
    }).catch(() => {
      if (!cancelled) {
        setError("Google Sign-In could not load. Try email instead.");
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, googleConfigured, restaurantId, mode]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "guest") {
        if (!fullName.trim()) throw new Error("Enter your name");
        if (!phone.trim()) throw new Error("Enter your phone");
        const isDelivery = fulfillment?.orderType === "delivery";
        const addressLine =
          (isDelivery
            ? fulfillment?.address_line_1
            : pickupAddressFallback) || pickupAddressFallback;
        if (addressLine.trim().length < 5) {
          throw new Error("Add a delivery address first");
        }
        await customerGuestCheckout({
          restaurantId,
          full_name: fullName,
          phone,
          address_line_1: addressLine,
          address_line_2: isDelivery
            ? fulfillment?.address_line_2
            : undefined,
          city: fulfillment?.city || "Faisalabad",
          latitude: isDelivery ? fulfillment?.latitude : null,
          longitude: isDelivery ? fulfillment?.longitude : null,
        });
      } else if (mode === "register") {
        if (!fullName.trim()) throw new Error("Enter your name");
        await customerRegister({
          email,
          password,
          full_name: fullName,
          phone: phone || undefined,
        });
        await customerLogin(email, password);
      } else {
        await customerLogin(email, password);
      }
      const me = await fetchCustomerMe();
      onAuthenticated(me);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center overflow-x-hidden sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-[#1A100C]/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-auth-title"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden overflow-x-hidden rounded-t-3xl border border-[#E9DED5] bg-[#FFFCF7] shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#E9DED5] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D9A51C] uppercase">
              {restaurantName}
            </p>
            <h2
              id="customer-auth-title"
              className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
            >
              {mode === "guest"
                ? "Continue as guest"
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
            </h2>
            <p className="mt-1 text-xs text-[#806D63]">
              {mode === "guest"
                ? "Checkout with name and phone — no password needed."
                : intent === "account"
                  ? "Sign in or create an account for faster reordering."
                  : "Same account as the app."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex flex-wrap gap-1 border-b border-[#E9DED5] px-3 pt-3 sm:px-5">
          {(intent === "checkout"
            ? (["guest", "register", "login"] as const)
            : (["login", "register"] as const)
          ).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={cn(
                "rounded-t-xl px-3 py-2.5 text-sm font-semibold transition",
                mode === m
                  ? "bg-white text-[#2B1A15] shadow-[0_-1px_0_#E9DED5]"
                  : "text-[#806D63] hover:text-[#2B1A15]"
              )}
            >
              {m === "guest"
                ? "Guest"
                : m === "register"
                  ? "Create account"
                  : "Sign in"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="space-y-3 overflow-y-auto px-5 py-5">
          {mode !== "guest" && googleConfigured ? (
            <>
              <div
                ref={googleBtnRef}
                className={cn(
                  "flex min-h-11 w-full justify-center",
                  busy && "pointer-events-none opacity-60"
                )}
              />
              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-[#E9DED5]" />
                <span className="text-[11px] font-semibold tracking-wide text-[#806D63] uppercase">
                  or email
                </span>
                <span className="h-px flex-1 bg-[#E9DED5]" />
              </div>
            </>
          ) : null}

          {mode === "guest" || mode === "register" ? (
            <>
              <label className="block text-xs font-semibold text-[#3A2018]">
                Full name
                <input
                  className={field}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </label>
              <label className="block text-xs font-semibold text-[#3A2018]">
                Phone
                <input
                  className={field}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  placeholder="03xxxxxxxxx"
                  required={mode === "guest"}
                />
              </label>
            </>
          ) : null}

          {mode !== "guest" ? (
            <>
              <label className="block text-xs font-semibold text-[#3A2018]">
                Email
                <input
                  type="email"
                  className={field}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </label>
              <PasswordInput
                label="Password"
                className={field}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
                minLength={8}
              />
            </>
          ) : null}

          {error ? (
            <p className="rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="mt-2 flex w-full items-center justify-center rounded-full bg-[#D9A51C] px-5 py-3 text-sm font-bold text-[#1A100C] disabled:opacity-60"
          >
            {busy
              ? "Please wait…"
              : mode === "guest"
                ? "Continue as guest"
                : mode === "login"
                  ? "Sign in"
                  : "Create account"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
