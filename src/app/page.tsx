import type { Metadata } from "next";
import { ServoraHomePage } from "@/components/servora/ServoraHomePage";

export const metadata: Metadata = {
  title: "Servora — Restaurant operations for growing groups",
  description:
    "Servora helps restaurant groups run live kitchen boards, separate menus per location, public restaurant pages, and one place to manage every service.",
};

export default function HomePage() {
  return <ServoraHomePage />;
}
