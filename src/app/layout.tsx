import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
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
  title: {
    default: "Restaurant operations",
    template: "%s",
  },
  description:
    "Live kitchen board, menus, restaurant pages, and analytics for your restaurant.",
  icons: {
    icon: [{ url: "/servora-mark.svg", type: "image/svg+xml" }],
    apple: [{ url: "/servora-mark.svg", type: "image/svg+xml" }],
    shortcut: ["/servora-mark.svg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FFFCF7",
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
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(window.matchMedia("(pointer: fine)").matches){document.documentElement.classList.add("has-custom-cursor");document.documentElement.style.cursor="none";}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-[#FFFCF7] text-[#2B1A15]">
        <RestaurantProvider>
          <Suspense fallback={null}>
            <CustomCursor />
          </Suspense>
          {children}
        </RestaurantProvider>
      </body>
    </html>
  );
}
