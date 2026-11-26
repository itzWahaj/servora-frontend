"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
import { isValidPkMobile, normalizePkMobile } from "@/lib/phone";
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

const tabMotion = {
  initial: { opacity: 0, x: 14 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -14 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
};

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
      />
    </svg>
  );
}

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
  const [googleReady, setGoogleReady] = useState(false);
  const [gateSnap, setGateSnap] = useState({ open, intent });
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const onAuthenticatedRef = useRef(onAuthenticated);
  const onCloseRef = useRef(onClose);
  const googleConfigured = isGoogleSignInConfigured();

  if (open !== gateSnap.open || intent !== gateSnap.intent) {
    setGateSnap({ open, intent });
    if (open) {
      setMode(intent === "account" ? "login" : "guest");
      setError("");
      setEmail("");
      setPassword("");
      setFullName("");
      setPhone("");
      setBusy(false);
      setGoogleReady(false);
    }
  }

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
    onCloseRef.current = onClose;
  }, [onAuthenticated, onClose]);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const scrollbarGap = window.innerWidth - html.clientWidth;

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
    if (!open || !googleConfigured || mode === "guest") {
      setGoogleReady(false);
      return;
    }
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    // Wait for tab enter animation so the host has a real width
    const timer = window.setTimeout(() => {
      const el = googleBtnRef.current;
      if (!el || cancelled) return;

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
      })
        .then((dispose) => {
          if (cancelled) {
            dispose();
            return;
          }
          cleanup = dispose;
          setGoogleReady(true);
        })
        .catch(() => {
          if (!cancelled) {
            setGoogleReady(false);
            setError("Google Sign-In could not load. Try email instead.");
          }
        });
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cleanup?.();
      setGoogleReady(false);
    };
  }, [open, googleConfigured, restaurantId, mode]);

  if (!open) return null;

  const tabs =
    intent === "checkout"
      ? (["guest", "register", "login"] as const)
      : (["login", "register"] as const);

  const title =
    mode === "guest"
      ? "Continue as guest"
      : mode === "login"
        ? "Sign in"
        : "Create account";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "guest") {
        if (!fullName.trim()) throw new Error("Enter your name");
        const normalizedPhone = normalizePkMobile(phone);
        if (!normalizedPhone) throw new Error("Enter your phone");
        if (!isValidPkMobile(normalizedPhone)) {
          throw new Error(
            "Phone must be 11 digits starting with 03 (e.g. 03001234567)."
          );
        }
        setPhone(normalizedPhone);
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
          phone: normalizedPhone,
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
        const normalizedPhone = phone.trim()
          ? normalizePkMobile(phone)
          : "";
        if (normalizedPhone && !isValidPkMobile(normalizedPhone)) {
          throw new Error(
            "Phone must be 11 digits starting with 03 (e.g. 03001234567)."
          );
        }
        if (normalizedPhone) setPhone(normalizedPhone);
        await customerRegister({
          email,
          password,
          full_name: fullName,
          phone: normalizedPhone || undefined,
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
    <div className="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden overscroll-none sm:items-center sm:p-6">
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
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D9A51C] uppercase">
              {restaurantName}
            </p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <h2
                  id="customer-auth-title"
                  className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
                >
                  {title}
                </h2>
                <p className="mt-1 text-xs text-[#806D63]">
                  {mode === "guest"
                    ? "Checkout with name and phone — no password needed."
                    : intent === "account"
                      ? "Sign in or create an account for faster reordering."
                      : "Same account as the app."}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="relative flex flex-wrap gap-1 border-b border-[#E9DED5] px-3 pt-3 sm:px-5">
          {tabs.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={cn(
                "relative rounded-t-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                mode === m ? "text-[#2B1A15]" : "text-[#806D63] hover:text-[#2B1A15]"
              )}
            >
              {mode === m ? (
                <motion.span
                  layoutId="auth-tab-pill"
                  className="absolute inset-0 rounded-t-xl bg-white shadow-[0_-1px_0_#E9DED5]"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              ) : null}
              <span className="relative z-10">
                {m === "guest"
                  ? "Guest"
                  : m === "register"
                    ? "Create account"
                    : "Sign in"}
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={submit}
          autoComplete="off"
          className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 py-5"
        >
          {/* Decoy fields — stop browsers stuffing staff/platform credentials */}
          <div
            aria-hidden
            className="pointer-events-none absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
          >
            <input type="text" name="fake-username" tabIndex={-1} />
            <input type="password" name="fake-password" tabIndex={-1} />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={tabMotion.initial}
              animate={tabMotion.animate}
              exit={tabMotion.exit}
              transition={tabMotion.transition}
              className="space-y-3"
            >
              {mode !== "guest" && googleConfigured ? (
                <>
                  <div
                    className={cn(
                      "relative w-full",
                      busy && "pointer-events-none opacity-60"
                    )}
                  >
                    <motion.div
                      aria-hidden
                      whileHover={googleReady ? { y: -1, scale: 1.01 } : undefined}
                      whileTap={googleReady ? { scale: 0.985 } : undefined}
                      className="pointer-events-none flex min-h-11 w-full items-center justify-center gap-3 rounded-full border border-[#E9DED5] bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(26,16,12,0.06)] ring-1 ring-[#4285F4]/10"
                    >
                      <GoogleMark className="h-5 w-5 shrink-0" />
                      <span className="text-sm font-semibold text-[#2B1A15]">
                        Continue with Google
                      </span>
                      {!googleReady ? (
                        <span className="absolute inset-0 animate-pulse rounded-full bg-white/50" />
                      ) : null}
                    </motion.div>
                    <div ref={googleBtnRef} className="absolute inset-0" />
                  </div>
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
                      name="customer-full-name"
                      autoComplete="off"
                      data-1p-ignore
                      data-lpignore="true"
                      required
                    />
                  </label>
                  <label className="block text-xs font-semibold text-[#3A2018]">
                    Phone
                    <input
                      className={cn(
                        field,
                        phone.trim() &&
                          !isValidPkMobile(phone) &&
                          "border-[#D9362B] focus:border-[#D9362B] focus:ring-[#D9362B]/20"
                      )}
                      value={phone}
                      onChange={(e) =>
                        setPhone(normalizePkMobile(e.target.value))
                      }
                      name="customer-phone"
                      autoComplete="off"
                      inputMode="numeric"
                      pattern="03[0-9]{9}"
                      maxLength={11}
                      placeholder="03001234567"
                      data-1p-ignore
                      data-lpignore="true"
                      required={mode === "guest"}
                      aria-invalid={
                        phone.trim().length > 0 && !isValidPkMobile(phone)
                      }
                    />
                    <span className="mt-1 block text-[11px] font-medium text-[#806D63]">
                      11 digits, starts with 03
                    </span>
                    {phone.trim() && !isValidPkMobile(phone) ? (
                      <span className="mt-1 block text-[11px] font-medium text-[#D9362B]">
                        Enter a valid mobile like 03001234567
                      </span>
                    ) : null}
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
                      name="customer-email"
                      autoComplete="off"
                      placeholder="you@email.com"
                      data-1p-ignore
                      data-lpignore="true"
                      data-form-type="other"
                      required
                    />
                  </label>
                  <PasswordInput
                    label="Password"
                    className={field}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    name="customer-password"
                    data-1p-ignore
                    data-lpignore="true"
                    placeholder="••••••••"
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
            </motion.div>
          </AnimatePresence>
        </form>
      </motion.div>
    </div>
  );
}
