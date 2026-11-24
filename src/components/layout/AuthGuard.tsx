"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useRestaurant } from "@/lib/store";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, authReady } = useRestaurant();
  const blocked = !authReady || !user;

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      router.replace("/login");
      return;
    }

    const onPlatform =
      pathname.startsWith("/platform") ||
      pathname.startsWith("/dashboard/platform");
    if (user.isPlatformAdmin && !onPlatform) {
      router.replace("/platform");
      return;
    }
    if (!user.isPlatformAdmin && onPlatform) {
      router.replace("/dashboard");
      return;
    }

    const kitchenOnly = user.role === "kitchen" || user.role === "staff";
    const waiterOnly = user.role === "waiter";
    const opsOnlyPaths = [
      "/dashboard/menu",
      "/dashboard/analytics",
      "/dashboard/customers",
      "/dashboard/settings",
      "/dashboard/staff",
      "/dashboard/tables",
    ];
    if (
      (kitchenOnly || waiterOnly) &&
      opsOnlyPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))
    ) {
      router.replace(waiterOnly ? "/dashboard/waiter" : "/dashboard/kitchen");
      return;
    }
    if (waiterOnly && pathname === "/dashboard") {
      router.replace("/dashboard/waiter");
      return;
    }
    if (kitchenOnly && pathname === "/dashboard") {
      router.replace("/dashboard/kitchen");
    }
  }, [authReady, user, pathname, router]);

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
