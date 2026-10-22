"use client";

import React from "react";
import { AuthGuard } from "@/components/layout/AuthGuard";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { DashboardPageTransition } from "@/components/layout/DashboardPageTransition";
import { OrderDetailsModal } from "@/components/orders/OrderDetailsModal";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-white text-[#2B1A15]">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col bg-white">
          <Header />
          <main className="lounge-scroll flex-1 overflow-y-auto bg-white p-6">
            <DashboardPageTransition>{children}</DashboardPageTransition>
          </main>
        </div>
        <OrderDetailsModal />
      </div>
    </AuthGuard>
  );
}
