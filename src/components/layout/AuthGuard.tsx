"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useRestaurant } from "@/lib/store";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, authReady } = useRestaurant();
  const blocked = !authReady || !user;

  useEffect(() => {
    if (authReady && !user) {
      router.replace("/login");
    }
  }, [authReady, user, router]);

  // Always keep the page segment mounted for Next.js instant navigation.
  return (
    <>
      {children}
      {blocked ? (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-white text-[#806D63]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E9DED5] border-t-[#3A2018]" />
          <p className="text-sm font-semibold">
            {!authReady ? "Checking session…" : "Redirecting to sign in…"}
          </p>
        </div>
      ) : null}
    </>
  );
}
