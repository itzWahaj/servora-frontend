import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";

export const metadata: Metadata = {
  title: "The Foodie's Lounge — Plates worth lingering over",
  description:
    "An open-kitchen lounge where fire, spice, and slow craft meet every night. Explore the menu, meet the crew, and visit The Foodie's Lounge.",
};

export default function HomePage() {
  return <LandingPage />;
}
