"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";

type UnsavedContextValue = {
  isDirty: boolean;
  setDirty: (dirty: boolean) => void;
  /** Optional save handler for “Save & leave” on the leave dialog. */
  registerSaveHandler: (fn: (() => void | Promise<void>) | null) => void;
  /** Returns false if navigation was blocked (caller should preventDefault). */
  requestNavigate: (href: string) => boolean;
};

const UnsavedChangesContext = createContext<UnsavedContextValue | null>(null);

export function useUnsavedChanges() {
  const ctx = useContext(UnsavedChangesContext);
  if (!ctx) {
    return {
      isDirty: false,
      setDirty: () => {},
      registerSaveHandler: () => {},
      requestNavigate: () => true,
    } satisfies UnsavedContextValue;
  }
  return ctx;
}

export function UnsavedChangesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [isDirty, setDirtyState] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const saveHandlerRef = useRef<(() => void | Promise<void>) | null>(null);
  const [hasSaveHandler, setHasSaveHandler] = useState(false);
  const [savingLeave, setSavingLeave] = useState(false);

  const setDirty = useCallback((dirty: boolean) => {
    setDirtyState(dirty);
    if (!dirty) setPendingHref(null);
  }, []);

  const registerSaveHandler = useCallback(
    (fn: (() => void | Promise<void>) | null) => {
      saveHandlerRef.current = fn;
      setHasSaveHandler(!!fn);
    },
    []
  );

  const requestNavigate = useCallback(
    (href: string) => {
      if (!isDirty) return true;
      const path = href.split("?")[0].split("#")[0];
      if (path === pathname) return true;
      setPendingHref(href);
      return false;
    },
    [isDirty, pathname]
  );

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  const value = useMemo(
    () => ({ isDirty, setDirty, registerSaveHandler, requestNavigate }),
    [isDirty, setDirty, registerSaveHandler, requestNavigate]
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      {pendingHref ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1A100C]/45 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-title"
            className="w-full max-w-md rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D9A51C]/20 text-[#3A2018]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="unsaved-title"
                  className="text-base font-black text-[#2B1A15]"
                >
                  Unsaved changes
                </h2>
                <p className="mt-1 text-sm text-[#806D63]">
                  Save or discard your settings before leaving this page.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={savingLeave}
                onClick={() => setPendingHref(null)}
                className="rounded-xl border border-[#E9DED5] bg-white px-4 py-2.5 text-sm font-bold text-[#3A2018]"
              >
                Stay
              </button>
              <button
                type="button"
                disabled={savingLeave}
                onClick={() => {
                  setDirty(false);
                  const href = pendingHref;
                  setPendingHref(null);
                  if (href) router.push(href);
                }}
                className="rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-4 py-2.5 text-sm font-bold text-[#806D63]"
              >
                Discard & leave
              </button>
              <button
                type="button"
                disabled={savingLeave || !hasSaveHandler}
                onClick={() => {
                  void (async () => {
                    setSavingLeave(true);
                    try {
                      await saveHandlerRef.current?.();
                      setDirty(false);
                      const href = pendingHref;
                      setPendingHref(null);
                      if (href) router.push(href);
                    } finally {
                      setSavingLeave(false);
                    }
                  })();
                }}
                className="rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"
              >
                {savingLeave ? "Saving…" : "Save & leave"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </UnsavedChangesContext.Provider>
  );
}
