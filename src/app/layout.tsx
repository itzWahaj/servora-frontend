import type { Metadata } from "next";
import "./globals.css";
import { RestaurantProvider } from "@/lib/store";
import { Outfit, Syne } from "next/font/google";
import { cn } from "@/lib/utils";
import { CustomCursor } from "@/components/CustomCursor";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-sans",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Restaurant Ops Console",
  description:
    "Multi-tenant restaurant operations: live kitchen board, menu management, customers, and analytics.",
  icons: {
    icon: [{ url: "/logo.jpg", type: "image/jpeg" }],
    apple: [{ url: "/logo.jpg", type: "image/jpeg" }],
    shortcut: ["/logo.jpg"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full bg-[#FFFCF7] text-[#2B1A15] antialiased",
        "font-sans",
        outfit.variable,
        syne.variable,
      )}
    >
      <body className="flex min-h-full flex-col bg-[#FFFCF7] text-[#2B1A15]">
        <RestaurantProvider>
          <CustomCursor />
          {children}
        </RestaurantProvider>
      </body>
    </html>
  );
}
