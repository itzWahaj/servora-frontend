"use client";

import { ViewTransition } from "react";

/**
 * Soft slide/fade between Order · Rewards · Orders · App.
 * Driven by Link `transitionTypes` (`nav-forward` / `nav-back` / `nav-fade`).
 */
export function CustomerPageTransition({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        "nav-fade": "nav-fade",
        default: "nav-fade",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        "nav-fade": "nav-fade",
        default: "nav-fade",
      }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
