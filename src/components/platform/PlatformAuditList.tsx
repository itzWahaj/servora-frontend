"use client";

import React from "react";
import Link from "next/link";
import {
  KeyRound,
  PauseCircle,
  PlayCircle,
  Power,
  PowerOff,
  ScrollText,
  Smartphone,
  UserCog,
  UtensilsCrossed,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AuditListItem = {
  id: number;
  action: string;
  action_display?: string;
  summary: string;
  actor_email?: string | null;
  created_at: string;
  restaurant_id?: number | null;
  restaurant_name?: string | null;
  ip_address?: string | null;
};

const ACTION_META: Record<
  string,
  { label: string; tone: string; Icon: typeof ScrollText }
> = {
  restaurant_created: {
    label: "Created",
    tone: "bg-[#4D8A35]/15 text-[#4D8A35]",
    Icon: UtensilsCrossed,
  },
  restaurant_updated: {
    label: "Updated",
    tone: "bg-[#3A2018]/10 text-[#3A2018]",
    Icon: ScrollText,
  },
  restaurant_enabled: {
    label: "Enabled",
    tone: "bg-[#4D8A35]/15 text-[#4D8A35]",
    Icon: Power,
  },
  restaurant_disabled: {
    label: "Disabled",
    tone: "bg-[#D9362B]/10 text-[#D9362B]",
    Icon: PowerOff,
  },
  orders_paused: {
    label: "Orders paused",
    tone: "bg-[#D9362B]/10 text-[#D9362B]",
    Icon: PauseCircle,
  },
  orders_resumed: {
    label: "Orders resumed",
    tone: "bg-[#4D8A35]/15 text-[#4D8A35]",
    Icon: PlayCircle,
  },
  owner_assigned: {
    label: "Owner",
    tone: "bg-[#D9A51C]/15 text-[#3A2018]",
    Icon: UserCog,
  },
  owner_password_reset: {
    label: "Password",
    tone: "bg-[#D9A51C]/15 text-[#3A2018]",
    Icon: KeyRound,
  },
  android_apk_updated: {
    label: "APK",
    tone: "bg-[#3A2018]/10 text-[#3A2018]",
    Icon: Smartphone,
  },
};

function humanizeAction(action: string) {
  return action
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function actionMeta(action: string) {
  return (
    ACTION_META[action] || {
      label: humanizeAction(action),
      tone: "bg-[#F5EDE4] text-[#3A2018]",
      Icon: ScrollText,
    }
  );
}

/** Compact relative time + absolute tooltip. */
export function formatAuditWhen(iso: string) {
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return { relative: iso, absolute: iso };
    const absolute = d.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    const diffMs = Date.now() - d.getTime();
    const sec = Math.round(diffMs / 1000);
    if (sec < 60) return { relative: "Just now", absolute };
    const min = Math.round(sec / 60);
    if (min < 60) return { relative: `${min}m ago`, absolute };
    const hr = Math.round(min / 60);
    if (hr < 24) return { relative: `${hr}h ago`, absolute };
    const day = Math.round(hr / 24);
    if (day < 7) return { relative: `${day}d ago`, absolute };
    return { relative: absolute, absolute };
  } catch {
    return { relative: iso, absolute: iso };
  }
}

function cleanSummary(
  summary: string,
  opts?: { hideRestaurantName?: string | null }
) {
  let text = summary.trim();
  const name = (opts?.hideRestaurantName || "").trim();
  if (name) {
    text = text
      .replace(new RegExp(`\\s+for\\s+'${escapeRegExp(name)}'`, "gi"), "")
      .replace(new RegExp(`\\s+to\\s+'${escapeRegExp(name)}'`, "gi"), "")
      .replace(new RegExp(`'${escapeRegExp(name)}'`, "gi"), "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }
  return text.replace(/\.$/, "");
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function PlatformAuditRow({
  event,
  hideRestaurantLink = false,
  restaurantName,
}: {
  event: AuditListItem;
  hideRestaurantLink?: boolean;
  /** When set, strip this restaurant name from the summary for a cleaner line. */
  restaurantName?: string | null;
}) {
  const meta = actionMeta(event.action);
  const Icon = meta.Icon;
  const when = formatAuditWhen(event.created_at);
  const summary = cleanSummary(event.summary, {
    hideRestaurantName: restaurantName || event.restaurant_name,
  });
  const label = event.action_display || meta.label;

  return (
    <li className="relative flex gap-3 px-5 py-4 transition-colors hover:bg-[#FFFCF7]">
      <div
        className={cn(
          "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E9DED5]",
          meta.tone
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide uppercase",
              meta.tone
            )}
          >
            {label}
          </span>
          {!hideRestaurantLink && event.restaurant_id ? (
            <Link
              href={`/platform/restaurants/${event.restaurant_id}`}
              className="truncate text-xs font-semibold text-[#D9A51C] hover:underline"
            >
              {event.restaurant_name || `Restaurant #${event.restaurant_id}`}
            </Link>
          ) : null}
          <span
            className="ml-auto text-[11px] font-semibold text-[#806D63]"
            title={when.absolute}
          >
            {when.relative}
          </span>
        </div>
        <p className="mt-1 text-sm font-semibold text-[#2B1A15]">{summary}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#806D63]">
          <span className="rounded-md bg-[#F5EDE4] px-1.5 py-0.5 font-semibold text-[#3A2018]">
            {event.actor_email || "system"}
          </span>
          <span className="hidden sm:inline" aria-hidden>
            ·
          </span>
          <span title={when.absolute}>{when.absolute}</span>
          {event.ip_address ? (
            <>
              <span aria-hidden>·</span>
              <span className="font-mono">{event.ip_address}</span>
            </>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function PlatformAuditList({
  events,
  emptyMessage = "No events yet.",
  hideRestaurantLink = false,
  restaurantName,
}: {
  events: AuditListItem[];
  emptyMessage?: string;
  hideRestaurantLink?: boolean;
  restaurantName?: string | null;
}) {
  if (!events.length) {
    return (
      <p className="px-5 py-8 text-center text-sm text-[#806D63]">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-[#E9DED5]">
      {events.map((event) => (
        <PlatformAuditRow
          key={event.id}
          event={event}
          hideRestaurantLink={hideRestaurantLink}
          restaurantName={restaurantName}
        />
      ))}
    </ul>
  );
}
