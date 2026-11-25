"use client";

import { Clock3, MapPin, Navigation, Phone } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  formatOperatingHours,
  hoursSubtitle,
} from "@/lib/tenant-public";

const TODAY_KEY = (() => {
  const d = new Date().getDay();
  return (
    [
      "sunday",
      "monday",
      "tuesday",
      "wednesday",
      "thursday",
      "friday",
      "saturday",
    ] as const
  )[d];
})();

/** Embeddable Google Maps src, or null → keep the generic placeholder. */
function mapsEmbedSrc(mapsUrl: string, address: string): string | null {
  const at = /@(-?\d+\.?\d*),(-?\d+\.?\d*)/.exec(mapsUrl);
  if (at) {
    return `https://maps.google.com/maps?q=${at[1]},${at[2]}&z=16&output=embed`;
  }
  const q = /[?&]q=([^&]+)/.exec(mapsUrl);
  if (q?.[1] && !/maps\.app\.goo\.gl/i.test(mapsUrl)) {
    return `https://maps.google.com/maps?q=${q[1]}&z=16&output=embed`;
  }
  const addr = address.trim();
  if (addr && addr !== "Address coming soon") {
    return `https://maps.google.com/maps?q=${encodeURIComponent(addr)}&z=16&output=embed`;
  }
  return null;
}

export function LandingVisit() {
  const { restaurant, links } = useTenantPublic();
  const hours = formatOperatingHours(restaurant.operating_hours);
  const subtitle = hoursSubtitle(restaurant.operating_hours);
  const addressLines = links.address
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const phones = (restaurant.phone || "")
    .split(/[/|,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const embedSrc = mapsEmbedSrc(links.mapsUrl, links.address);

  return (
    <section
      id="hours"
      className="relative overflow-hidden bg-[#FFFCF7] py-20 sm:py-28"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(217,165,28,0.12),transparent_60%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%232B1A15' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />

      <div className="relative mx-auto max-w-5xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#D9A51C] uppercase">
            Plan your visit
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-[#2B1A15] sm:text-5xl">
            Hours &amp; Location
          </h2>
          <p className="mt-3 text-sm text-[#5C463C] sm:text-base">
            {links.address}
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 md:gap-6">
          <article className="relative overflow-hidden rounded-3xl border border-[#E9DED5] bg-white p-7 shadow-[0_18px_40px_rgba(26,16,12,0.08)] sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#3A2018]">
                <Clock3 className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]">
                  Opening hours
                </h3>
                <p className="text-xs text-[#806D63]">{subtitle}</p>
              </div>
            </div>

            <ul className="mt-7 space-y-0 divide-y divide-[#E9DED5]">
              {hours.map((row) => {
                const isToday = row.key === TODAY_KEY;
                return (
                  <li
                    key={row.day}
                    className={`flex items-baseline justify-between gap-4 py-3.5 first:pt-0 last:pb-0 ${
                      isToday ? "rounded-xl bg-[#F5EDE4]/70 px-3 -mx-1" : ""
                    }`}
                  >
                    <span
                      className={`text-sm font-medium ${
                        isToday ? "font-bold text-[#3A2018]" : "text-[#3A2018]"
                      }`}
                    >
                      {row.day}
                      {isToday ? (
                        <span className="ml-2 rounded-full bg-[#D9A51C]/25 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-[#3A2018] uppercase">
                          Today
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`shrink-0 text-sm tabular-nums ${
                        row.isClosed
                          ? "text-[#B5A49A]"
                          : isToday
                            ? "font-semibold text-[#3A2018]"
                            : "text-[#806D63]"
                      }`}
                    >
                      {row.time}
                    </span>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 rounded-2xl bg-[#F5EDE4]/80 px-4 py-3 text-xs leading-relaxed text-[#5C463C]">
              Holidays and special events may shift service — check socials
              before you head out.
            </p>
          </article>

          <article className="relative flex flex-col overflow-hidden rounded-3xl border border-[#E9DED5] bg-white p-7 shadow-[0_18px_40px_rgba(26,16,12,0.08)] sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#3A2018]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]">
                  Find us
                </h3>
                <p className="text-xs text-[#806D63]">
                  {addressLines[addressLines.length - 1] || "Location"}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-1 flex-col">
              <p className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-[#2B1A15]">
                {addressLines[0] || restaurant.name}
              </p>
              {addressLines.length > 1 ? (
                <p className="mt-1 text-sm leading-relaxed text-[#5C463C]">
                  {addressLines.slice(1).join(", ")}
                </p>
              ) : null}

              {phones.length > 0 ? (
                <div className="mt-3 space-y-1">
                  {phones.map((phone) => (
                    <a
                      key={phone}
                      href={`tel:${phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1.5 text-sm text-[#806D63] transition hover:text-[#3A2018]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#D9A51C]" />
                      {phone}
                    </a>
                  ))}
                </div>
              ) : null}

              <div className="mt-6 flex-1 overflow-hidden rounded-2xl border border-[#E9DED5] bg-[#F5EDE4]">
                {embedSrc ? (
                  <iframe
                    title={`${restaurant.name} on Google Maps`}
                    src={embedSrc}
                    className="h-40 w-full border-0 sm:h-44"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                ) : (
                  <div className="relative flex h-40 flex-col items-center justify-center gap-2 px-6 text-center sm:h-44">
                    <div
                      aria-hidden
                      className="absolute inset-0 opacity-40"
                      style={{
                        backgroundImage:
                          "radial-gradient(circle at 30% 40%, rgba(217,165,28,0.35), transparent 45%), radial-gradient(circle at 70% 60%, rgba(58,32,24,0.2), transparent 50%)",
                      }}
                    />
                    <MapPin className="relative h-8 w-8 text-[#D9A51C]" />
                    <p className="relative text-sm font-medium text-[#2B1A15]">
                      {restaurant.name}
                    </p>
                    <p className="relative text-xs text-[#806D63]">
                      Tap below for turn-by-turn directions
                    </p>
                  </div>
                )}
              </div>

              {links.mapsUrl ? (
                <a
                  href={links.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#D9A51C] px-5 py-3 text-sm font-semibold text-[#1A100C] transition hover:bg-[#E8B82A]"
                >
                  <Navigation className="h-4 w-4" />
                  Open in Google Maps
                </a>
              ) : null}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
