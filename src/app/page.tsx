import type { Metadata } from "next";
import { ServoraHomePage } from "@/components/servora/ServoraHomePage";

export const metadata: Metadata = {
  title: "Servora — The operating system for restaurant networks",
  description:
    "Servora is a multi-tenant restaurant operations platform: live kitchen boards, isolated menus, public storefronts, and platform control for every restaurant you run.",
};

export default function HomePage() {
  return <ServoraHomePage />;
}
