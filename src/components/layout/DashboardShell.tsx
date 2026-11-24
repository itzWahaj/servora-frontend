"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { DashboardPageTransition } from "@/components/layout/DashboardPageTransition";
import { DocumentTitle } from "@/components/layout/DocumentTitle";
import { OrderDetailsModal } from "@/components/orders/OrderDetailsModal";
import { UnsavedChangesProvider } from "@/lib/unsaved-changes";
import { cn } from "@/lib/utils";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPlatform = pathname.startsWith("/platform");

  return (
    <AuthGuard>
      <UnsavedChangesProvider>
        <DocumentTitle />
        <div className="flex min-h-screen bg-white text-[#2B1A15]">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col bg-white">
            <Header />
            <main
              className={cn(
                "lounge-scroll flex-1 overflow-y-auto p-6",
                isPlatform
                  ? "bg-[radial-gradient(ellipse_80%_40%_at_100%_0%,rgba(232,184,74,0.08),transparent_50%),#F7F4F0]"
                  : "bg-white",
              )}
            >
              <DashboardPageTransition>{children}</DashboardPageTransition>
            </main>
          </div>
          <OrderDetailsModal />
        </div>
      </UnsavedChangesProvider>
    </AuthGuard>
  );
}
