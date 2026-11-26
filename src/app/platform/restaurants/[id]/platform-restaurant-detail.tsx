"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Power,
  PowerOff,
  Save,
  Smartphone,
  UserCog,
  X,
} from "lucide-react";
import { PlatformAuditList } from "@/components/platform/PlatformAuditList";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { PasswordInput } from "@/components/ui/password-input";
import { PaymentSettingsCard } from "@/components/payments/PaymentSettingsCard";
import { api, type UploadProgress } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import type { RestaurantPaymentSettings } from "@/lib/payment-types";
import {
  formatPkr,
  type PlatformRestaurant,
} from "@/lib/platform-types";
import { useRestaurant } from "@/lib/store";

function formatBytes(n: number) {
  if (!Number.isFinite(n) || n < 0) return "0 B";
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatSpeed(bps: number) {
  if (!Number.isFinite(bps) || bps < 200) return "—";
  return `${formatBytes(bps)}/s`;
}

function formatEta(seconds: number | null, phase: UploadProgress["phase"]) {
  if (phase === "processing") return "Finishing on server…";
  if (seconds == null || !Number.isFinite(seconds)) return "Calculating ETA…";
  if (seconds <= 1) return "Almost done";
  if (seconds < 60) return `~${Math.ceil(seconds)}s left`;
  const m = Math.floor(seconds / 60);
  const s = Math.ceil(seconds % 60);
  return `~${m}m ${String(s).padStart(2, "0")}s left`;
}

export default function PlatformRestaurantDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useRestaurant();
  const [row, setRow] = useState<PlatformRestaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [ownerForm, setOwnerForm] = useState({
    owner_email: "",
    owner_password: "",
    owner_full_name: "",
    replace_existing: true,
  });
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerSaving, setOwnerSaving] = useState(false);
  const [ownerModalError, setOwnerModalError] = useState("");
  const [ownerPhase, setOwnerPhase] = useState<"form" | "success">("form");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    description: "",
    website: "",
    facebook_url: "",
    instagram_url: "",
    maps_url: "",
    logo_url: "",
    delivery_fee: "",
    min_order_amount: "",
    android_apk_url: "",
    android_app_version: "",
    android_package_name: "",
  });
  const [apkUploading, setApkUploading] = useState(false);
  const [apkProgress, setApkProgress] = useState<UploadProgress | null>(null);
  const [apkFileName, setApkFileName] = useState("");
  const [apkSuccess, setApkSuccess] = useState<string | null>(null);
  const [logoUploading, setLogoUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = (await api.getPlatformRestaurant(id)) as PlatformRestaurant;
      setRow(data);
      setForm({
        name: data.name || "",
        phone: data.phone || "",
        email: data.email || "",
        address: data.address || "",
        description: data.description || "",
        website: data.website || "",
        facebook_url: data.facebook_url || "",
        instagram_url: data.instagram_url || "",
        maps_url: data.maps_url || "",
        logo_url: data.logo_url || "",
        delivery_fee: String(data.delivery_fee ?? ""),
        min_order_amount: String(data.min_order_amount ?? ""),
        android_apk_url: data.android_apk_url || "",
        android_app_version: data.android_app_version || "",
        android_package_name: data.android_package_name || "",
      });
      {
        const email = data.owners?.[0]?.email || "";
        const storedName = (data.owners?.[0]?.full_name || "").trim();
        setOwnerForm((prev) => ({
          ...prev,
          owner_email: email,
          owner_full_name: storedName || email.split("@")[0] || "",
          owner_password: "",
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restaurant");
      setRow(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!user?.isPlatformAdmin || !id) return;
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [user?.isPlatformAdmin, id, load]);

  const applyApkFields = useCallback(
    (data: Partial<PlatformRestaurant>) => {
      setForm((prev) => ({
        ...prev,
        android_apk_url:
          data.android_apk_url != null
            ? String(data.android_apk_url)
            : prev.android_apk_url,
        android_app_version:
          data.android_app_version != null && data.android_app_version !== ""
            ? String(data.android_app_version)
            : prev.android_app_version,
        android_package_name:
          data.android_package_name != null && data.android_package_name !== ""
            ? String(data.android_package_name)
            : prev.android_package_name,
      }));
    },
    []
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      // Never send APK fields here — empty URL would wipe a successful upload.
      const updated = (await api.updatePlatformRestaurant(id, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
        website: form.website.trim(),
        facebook_url: form.facebook_url.trim(),
        instagram_url: form.instagram_url.trim(),
        maps_url: form.maps_url.trim(),
        logo_url: form.logo_url.trim(),
        delivery_fee: form.delivery_fee ? Number(form.delivery_fee) : undefined,
        min_order_amount: form.min_order_amount
          ? Number(form.min_order_amount)
          : undefined,
      })) as PlatformRestaurant;
      setRow(updated);
      applyApkFields(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const saveApkFields = async () => {
    setSaving(true);
    setError(null);
    setApkSuccess(null);
    try {
      const url = form.android_apk_url.trim();
      const payload: Record<string, string> = {
        android_app_version: form.android_app_version.trim(),
        android_package_name: form.android_package_name.trim(),
      };
      // Only send URL when set — blank would erase the uploaded file URL.
      if (url) payload.android_apk_url = url;
      const updated = (await api.updatePlatformRestaurant(
        id,
        payload
      )) as PlatformRestaurant;
      setRow(updated);
      applyApkFields(updated);
      const version = updated.android_app_version || form.android_app_version;
      const pkg = updated.android_package_name || form.android_package_name;
      setApkSuccess(
        [
          "APK fields saved.",
          version ? `Version ${version}` : null,
          pkg ? `Package ${pkg}` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const uploadApk = async (file: File | null) => {
    if (!file) return;
    if (file.size > 512 * 1024 * 1024) {
      setError("APK must be 512 MB or smaller.");
      return;
    }
    setApkUploading(true);
    setApkFileName(file.name);
    setApkSuccess(null);
    setApkProgress({
      loaded: 0,
      total: file.size || 0,
      percent: 0,
      bytesPerSecond: 0,
      etaSeconds: null,
      phase: "uploading",
    });
    setError(null);
    try {
      // Don't send version/package — server reads them from the APK.
      const updated = (await api.uploadPlatformAndroidApk(id, {
        file,
        onProgress: setApkProgress,
      })) as PlatformRestaurant;

      let next = updated;
      if (!next?.android_apk_url) {
        // Response may omit URL after proxy quirks — reload from API.
        next = (await api.getPlatformRestaurant(id)) as PlatformRestaurant;
      }
      if (!next?.android_apk_url) {
        throw new Error(
          "Upload finished but no APK URL was saved. Try pasting a hosted URL, or re-upload a smaller APK."
        );
      }
      setRow(next);
      applyApkFields(next);
      const version = next.android_app_version || "";
      const pkg = next.android_package_name || "";
      setApkSuccess(
        [
          `Upload complete — ${file.name}`,
          version ? `Version ${version}` : null,
          pkg ? `Package ${pkg}` : null,
          "URL filled in below. Public app page is ready.",
        ]
          .filter(Boolean)
          .join(" · ")
      );
    } catch (err) {
      setApkSuccess(null);
      setError(err instanceof Error ? err.message : "APK upload failed");
      // Still refresh — file may have landed even if the proxy response was empty.
      try {
        const refreshed = (await api.getPlatformRestaurant(
          id
        )) as PlatformRestaurant;
        setRow(refreshed);
        applyApkFields(refreshed);
        if (refreshed.android_apk_url) {
          setApkSuccess(
            `Upload may have succeeded — URL is set${
              refreshed.android_app_version
                ? ` · Version ${refreshed.android_app_version}`
                : ""
            }.`
          );
          setError(null);
        }
      } catch {
        /* ignore */
      }
    } finally {
      setApkUploading(false);
      setApkProgress(null);
      setApkFileName("");
    }
  };

  const runLifecycle = async (
    action: "enable" | "disable" | "pause" | "resume"
  ) => {
    setError(null);
    try {
      let updated: PlatformRestaurant;
      if (action === "enable")
        updated = (await api.enablePlatformRestaurant(id)) as PlatformRestaurant;
      else if (action === "disable")
        updated = (await api.disablePlatformRestaurant(id)) as PlatformRestaurant;
      else if (action === "pause")
        updated = (await api.pausePlatformRestaurantOrders(
          id
        )) as PlatformRestaurant;
      else
        updated = (await api.resumePlatformRestaurantOrders(
          id
        )) as PlatformRestaurant;
      setRow(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  };

  const openOwnerModal = () => {
    const owner = row?.owners?.[0];
    const email = owner?.email || "";
    const storedName = (owner?.full_name || "").trim();
    setOwnerForm({
      owner_email: email,
      // Prefill whatever is shown on the card so edits aren't against a blank field
      owner_full_name: storedName || email.split("@")[0] || "",
      owner_password: "",
      replace_existing: true,
    });
    setOwnerModalError("");
    setOwnerPhase("form");
    setOwnerModalOpen(true);
  };

  const closeOwnerModal = () => {
    if (ownerSaving) return;
    setOwnerModalOpen(false);
    setOwnerModalError("");
    setOwnerPhase("form");
    setOwnerForm((prev) => ({ ...prev, owner_password: "" }));
  };

  const assignOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerForm.owner_email.trim()) {
      setOwnerModalError("Owner email is required.");
      return;
    }
    const fullName = ownerForm.owner_full_name.trim();
    if (fullName.length < 2) {
      setOwnerModalError("Enter the owner’s full name (at least 2 characters).");
      return;
    }
    setOwnerSaving(true);
    setOwnerModalError("");
    setError(null);
    try {
      const result = (await api.assignPlatformRestaurantOwner(id, {
        owner_email: ownerForm.owner_email.trim(),
        owner_password: ownerForm.owner_password || undefined,
        owner_full_name: fullName,
        replace_existing: ownerForm.replace_existing,
      })) as { owner?: { id?: number; full_name?: string; email?: string } };

      const ownerId = result?.owner?.id ?? row?.owners?.[0]?.id;
      if (ownerId) {
        await api.updatePlatformUser(ownerId, { full_name: fullName });
      }

      const savedName = (result?.owner?.full_name || fullName).trim();
      const savedEmail =
        result?.owner?.email || ownerForm.owner_email.trim();

      const applySavedOwner = (
        prev: PlatformRestaurant | null
      ): PlatformRestaurant | null => {
        if (!prev) return prev;
        const owners = [...(prev.owners || [])];
        if (owners.length === 0) {
          owners.push({
            id: ownerId || 0,
            email: savedEmail,
            role: "owner",
            full_name: savedName,
            is_active: true,
          });
        } else {
          owners[0] = {
            ...owners[0],
            email: savedEmail,
            full_name: savedName,
          };
        }
        return { ...prev, owners };
      };

      // Optimistic UI, then re-apply after reload so a stale GET can’t flash “admin”
      setRow(applySavedOwner);
      setOwnerForm((prev) => ({
        ...prev,
        owner_email: savedEmail,
        owner_full_name: savedName,
        owner_password: "",
      }));
      setOwnerPhase("success");
      await load();
      setRow(applySavedOwner);
      setOwnerForm((prev) => ({
        ...prev,
        owner_email: savedEmail,
        owner_full_name: savedName,
        owner_password: "",
      }));
    } catch (err) {
      setOwnerModalError(
        err instanceof Error ? err.message : "Owner update failed"
      );
    } finally {
      setOwnerSaving(false);
    }
  };

  if (!user?.isPlatformAdmin) {
    return (
      <div className="rounded-2xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
        Platform admin access required.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
        Loading restaurant…
      </div>
    );
  }

  if (!row) {
    return (
      <div className="space-y-4">
        <Link
          href="/platform/restaurants"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#3A2018]"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error || "Restaurant not found."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <Link
            href="/platform/restaurants"
            className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-[#806D63] hover:text-[#3A2018]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All restaurants
          </Link>
          <h2 className="text-2xl font-black tracking-tight text-[#3A2018]">
            {row.name}
          </h2>
          <p className="mt-1 text-sm text-[#806D63]">
            #{row.id} · {row.slug}
          </p>
          <a
            href={`/${encodeURIComponent(row.slug)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-1.5 text-xs font-bold text-[#3A2018] transition hover:border-[#D9A51C]/50 hover:bg-[#FFFCF7]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#D9A51C]" />
            Open landing page
          </a>
        </div>
        <div className="flex flex-wrap gap-2">
          {row.is_accepting_orders ? (
            <button
              type="button"
              disabled={!row.is_active}
              onClick={() => void runLifecycle("pause")}
              className="dashboard-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#3A2018]"
              title="Stop new customer orders — staff can still work"
            >
              <PauseCircle className="h-3.5 w-3.5" /> Pause orders
            </button>
          ) : (
            <button
              type="button"
              disabled={!row.is_active}
              onClick={() => void runLifecycle("resume")}
              className="dashboard-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#3A2018]"
              title="Allow customers to place orders again"
            >
              <PlayCircle className="h-3.5 w-3.5" /> Resume orders
            </button>
          )}
          {row.is_active ? (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Disable "${row.name}"?\n\nThis suspends the tenant (not just orders).`
                  )
                ) {
                  void runLifecycle("disable");
                }
              }}
              className="dashboard-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#806D63]"
              title="Suspend the whole restaurant tenant"
            >
              <PowerOff className="h-3.5 w-3.5" /> Disable tenant
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void runLifecycle("enable")}
              className="dashboard-btn inline-flex items-center gap-1.5 rounded-xl border border-[#4D8A35]/40 bg-white px-3 py-2 text-xs font-bold text-[#4D8A35]"
            >
              <Power className="h-3.5 w-3.5" /> Enable tenant
            </button>
          )}
        </div>
      </div>

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      {row.stats ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Active orders", String(row.stats.active_orders)],
            ["Total orders", String(row.stats.total_orders)],
            ["Staff", String(row.stats.staff_count)],
            ["Customers", String(row.stats.customer_count)],
            ["Revenue", formatPkr(row.stats.revenue)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-3xl border border-[#E9DED5] bg-white p-4"
            >
              <p className="text-[11px] font-semibold tracking-wider text-[#806D63] uppercase">
                {label}
              </p>
              <p className="mt-1 text-xl font-black text-[#2B1A15]">{value}</p>
            </div>
          ))}
        </div>
      ) : null}

      <PaymentSettingsCard
        restaurantKey={id}
        title="Online payments (JazzCash / EasyPaisa)"
        defaultOpen={false}
        storageKey={`platform-restaurant-${id}-payments`}
        load={async () =>
          (await api.getPlatformRestaurantPaymentSettings(
            id
          )) as RestaurantPaymentSettings
        }
        save={async (data) =>
          (await api.updatePlatformRestaurantPaymentSettings(
            id,
            data
          )) as RestaurantPaymentSettings
        }
        description="Merchant credentials for this tenant. Owner can also edit these in Dashboard → Settings. COD is always available."
      />

      <CollapsibleCard
        title={<span className="tracking-wide uppercase">Restaurant profile</span>}
        description="Public listing details, branding, and delivery basics."
        defaultOpen={false}
        storageKey={`platform-restaurant-${id}-profile`}
      >
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              ["name", "Name"],
              ["phone", "Phone"],
              ["email", "Email"],
              ["address", "Address"],
              ["website", "Website"],
              ["facebook_url", "Facebook URL"],
              ["instagram_url", "Instagram URL"],
              ["maps_url", "Maps URL"],
              ["delivery_fee", "Delivery fee"],
              ["min_order_amount", "Min order amount"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="block text-xs font-semibold text-[#806D63]">
              {label}
              <input
                value={form[key]}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [key]: e.target.value }))
                }
                className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
              />
            </label>
          ))}
          <div className="space-y-2 md:col-span-2">
            <span className="block text-xs font-semibold text-[#806D63]">
              Restaurant logo
            </span>
            {form.logo_url ? (
              <div className="overflow-hidden rounded-xl border border-[#E9DED5] bg-[#FFFCF7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl(form.logo_url)}
                  alt=""
                  className="mx-auto h-28 w-auto max-w-full object-contain p-3"
                />
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-3.5 py-2 text-xs font-semibold text-[#3A2018]">
                {logoUploading ? "Uploading…" : "Upload logo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  disabled={logoUploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setLogoUploading(true);
                    setError(null);
                    void api
                      .uploadPlatformRestaurantLogo(id, { file })
                      .then((data) => {
                        const logo =
                          (data as { logo_url?: string })?.logo_url || "";
                        if (logo) {
                          setForm((prev) => ({ ...prev, logo_url: logo }));
                          setRow((prev) =>
                            prev ? { ...prev, logo_url: logo } : prev
                          );
                        }
                      })
                      .catch((err) =>
                        setError(
                          err instanceof Error
                            ? err.message
                            : "Logo upload failed"
                        )
                      )
                      .finally(() => setLogoUploading(false));
                  }}
                />
              </label>
            </div>
            <input
              value={form.logo_url}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, logo_url: e.target.value }))
              }
              placeholder="Or paste logo URL…"
              className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
            />
            <p className="text-[10px] text-[#806D63]">
              Used in ops dashboard and the customer mobile app. Rebuild the tenant
              APK to refresh the Android home-screen icon.
            </p>
          </div>
          <label className="block text-xs font-semibold text-[#806D63] md:col-span-2">
            Description
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
              rows={3}
              className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save changes"}
        </button>
      </form>
      </CollapsibleCard>

      <CollapsibleCard
        title={
          <span className="tracking-wide uppercase">Android customer APK</span>
        }
        description="Servora managers only. White-label build for this restaurant — the public page App menu uses this URL; leave blank to hide the download. APKs up to 512 MB upload in chunks with live progress; version and package name are read from the APK automatically when possible. Sideloaded APKs often trigger Google Play Protect — customers must tap “Install anyway” (Play Store listing removes that warning)."
        icon={Smartphone}
        defaultOpen={false}
        storageKey={`platform-restaurant-${id}-apk`}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-xs font-semibold text-[#806D63] md:col-span-2">
            APK / store URL
            <input
              value={form.android_apk_url}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  android_apk_url: e.target.value,
                }))
              }
              placeholder="https://…/app.apk or Play Store link"
              className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Version
            <input
              value={form.android_app_version}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  android_app_version: e.target.value,
                }))
              }
              placeholder="1.2.0"
              className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Package name
            <input
              value={form.android_package_name}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  android_package_name: e.target.value,
                }))
              }
              placeholder="com.servora.yourrestaurant"
              className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label
            className={`dashboard-btn inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] px-3 py-2 text-xs font-bold text-[#3A2018] ${
              apkUploading
                ? "cursor-not-allowed bg-[#E9DED5] opacity-70"
                : "cursor-pointer bg-[#F5EDE4]"
            }`}
          >
            <input
              type="file"
              accept=".apk,application/vnd.android.package-archive"
              className="hidden"
              disabled={apkUploading}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                e.target.value = "";
                void uploadApk(file);
              }}
            />
            {apkUploading
              ? apkProgress?.phase === "processing"
                ? "Processing…"
                : `Uploading ${apkProgress?.percent ?? 0}%`
              : "Upload APK"}
          </label>
          <button
            type="button"
            disabled={saving || apkUploading}
            onClick={() => void saveApkFields()}
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            Save APK fields
          </button>
          {row?.slug ? (
            <a
              href={`/${encodeURIComponent(row.slug)}/app`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3A2018] underline-offset-2 hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open public app page
            </a>
          ) : (
            <span className="text-[11px] font-medium text-[#806D63]">
              No public slug yet
            </span>
          )}
        </div>

        {apkUploading && apkProgress ? (
          <div className="rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4">
            <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#2B1A15]">
                  {apkFileName || "app.apk"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#806D63]">
                  {apkProgress.phase === "processing"
                    ? "Assembling APK and reading version / package…"
                    : `Uploading in chunks (${formatBytes(apkProgress.loaded)} so far)`}
                </p>
              </div>
              <div className="text-right">
                <p className="text-lg font-black tabular-nums text-[#3A2018]">
                  {apkProgress.percent}%
                </p>
                <p className="text-[11px] font-semibold text-[#806D63]">
                  {formatEta(apkProgress.etaSeconds, apkProgress.phase)}
                </p>
              </div>
            </div>

            <div
              className="h-2.5 overflow-hidden rounded-full bg-[#E9DED5]"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={apkProgress.percent}
              aria-label="APK upload progress"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-200 ease-out ${
                  apkProgress.phase === "processing"
                    ? "animate-pulse bg-[#D9A51C]"
                    : "bg-[#3A2018]"
                }`}
                style={{
                  width: `${Math.max(apkProgress.percent, 2)}%`,
                }}
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#806D63]">
              <span>
                {formatBytes(apkProgress.loaded)}
                {apkProgress.total > 0
                  ? ` / ${formatBytes(apkProgress.total)}`
                  : ""}
              </span>
              <span>
                {apkProgress.phase === "processing"
                  ? "Server processing"
                  : `Speed ${formatSpeed(apkProgress.bytesPerSecond)}`}
              </span>
            </div>
          </div>
        ) : null}

        {apkSuccess && !apkUploading ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-[#4D8A35]/25 bg-[#4D8A35]/10 px-4 py-3"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#4D8A35]" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#2B5A1F]">APK ready</p>
              <p className="mt-0.5 text-xs font-medium leading-relaxed text-[#3A2018]/80">
                {apkSuccess}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setApkSuccess(null)}
              className="rounded-lg p-1 text-[#4D8A35] hover:bg-[#4D8A35]/10"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </CollapsibleCard>

      <CollapsibleCard
        title={<span className="tracking-wide uppercase">Owner access</span>}
        description="Current owner login for this tenant. Open the modal to change email, name, or password."
        defaultOpen={false}
        storageKey={`platform-restaurant-${id}-owner`}
      >
        {(row.owners || []).length === 0 ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#806D63]">No owner assigned yet.</p>
            <button
              type="button"
              onClick={openOwnerModal}
              className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white"
            >
              <UserCog className="h-4 w-4 text-[#D9A51C]" />
              Assign owner
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {(row.owners || []).map((owner) => (
              <div
                key={owner.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="truncate text-sm font-bold text-[#2B1A15]">
                    {owner.full_name || owner.email.split("@")[0]}
                  </p>
                  <p className="truncate text-xs text-[#806D63]">{owner.email}</p>
                  {owner.phone ? (
                    <p className="truncate text-xs text-[#806D63]">{owner.phone}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="inline-flex rounded-md bg-[#3A2018]/10 px-1.5 py-0.5 text-[10px] font-bold capitalize text-[#3A2018]">
                      {owner.role}
                    </span>
                    <span
                      className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                        owner.is_active === false
                          ? "bg-[#D9362B]/10 text-[#D9362B]"
                          : "bg-[#4D8A35]/15 text-[#4D8A35]"
                      }`}
                    >
                      {owner.is_active === false ? "Inactive login" : "Active login"}
                    </span>
                  </div>
                  <p className="pt-1 text-[11px] text-[#806D63]">
                    Editable here: email, display name, and password. Phone is
                    shown when set on the account.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openOwnerModal}
                  className="dashboard-btn inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#3A2018] hover:bg-[#F5EDE4]"
                >
                  <UserCog className="h-3.5 w-3.5 text-[#D9A51C]" />
                  Change details
                </button>
              </div>
            ))}
          </div>
        )}
      </CollapsibleCard>

      <AnimatedModal
        open={ownerModalOpen}
        onClose={closeOwnerModal}
        sheetOnMobile
        labelledBy="owner-access-modal-title"
        zIndexClassName="z-[85]"
        panelClassName="flex max-h-[min(92vh,640px)] max-w-lg flex-col rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="shrink-0 border-b border-[#E9DED5] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="owner-access-modal-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                {ownerPhase === "success"
                  ? "Owner updated"
                  : "Change owner details"}
              </h2>
              <p className="mt-1 text-xs text-[#806D63]">
                {ownerPhase === "success"
                  ? `Login for ${row.name} is ready.`
                  : "Update email, full name, or set a new password for this tenant."}
              </p>
            </div>
            <button
              type="button"
              onClick={closeOwnerModal}
              className="shrink-0 rounded-xl border border-[#E9DED5] p-2 text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {ownerPhase === "success" ? (
          <div className="flex flex-col items-center gap-4 px-5 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4D8A35]/15 text-[#4D8A35]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#2B1A15]">
                Owner details saved
              </p>
              <p className="mt-1 text-xs text-[#806D63]">
                {ownerForm.owner_full_name || ownerForm.owner_email} ·{" "}
                {ownerForm.owner_email}
              </p>
            </div>
            <button
              type="button"
              onClick={closeOwnerModal}
              className="mt-1 rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => void assignOwner(e)}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[#806D63] sm:col-span-2">
                Owner email
                <input
                  required
                  type="email"
                  value={ownerForm.owner_email}
                  onChange={(e) =>
                    setOwnerForm((prev) => ({
                      ...prev,
                      owner_email: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-semibold text-[#806D63] sm:col-span-2">
                Full name
                <input
                  required
                  minLength={2}
                  value={ownerForm.owner_full_name}
                  onChange={(e) =>
                    setOwnerForm((prev) => ({
                      ...prev,
                      owner_full_name: e.target.value,
                    }))
                  }
                  placeholder="e.g. Muhammad Wahaj"
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
                />
              </label>
              <div className="sm:col-span-2">
                <PasswordInput
                  label="New password (optional)"
                  value={ownerForm.owner_password}
                  onChange={(e) =>
                    setOwnerForm((prev) => ({
                      ...prev,
                      owner_password: e.target.value,
                    }))
                  }
                  autoComplete="new-password"
                  placeholder="Leave blank to keep current"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#806D63] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={ownerForm.replace_existing}
                  onChange={(e) =>
                    setOwnerForm((prev) => ({
                      ...prev,
                      replace_existing: e.target.checked,
                    }))
                  }
                />
                Replace existing owners
              </label>
            </div>

            {ownerModalError ? (
              <p className="text-sm font-medium text-[#D9362B]">
                {ownerModalError}
              </p>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E9DED5] pt-4">
              <button
                type="button"
                onClick={closeOwnerModal}
                disabled={ownerSaving}
                className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={ownerSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                <UserCog className="h-3.5 w-3.5 text-[#D9A51C]" />
                {ownerSaving ? "Saving…" : "Save owner"}
              </button>
            </div>
          </form>
        )}
      </AnimatedModal>

      <CollapsibleCard
        title={
          <span className="tracking-wide uppercase">
            Recent audit for this restaurant
          </span>
        }
        description="Latest platform actions on this tenant"
        defaultOpen={false}
        storageKey={`platform-restaurant-${id}-audit`}
        bodyClassName="!p-0 !space-y-0"
      >
        <PlatformAuditList
          events={row.recent_audit || []}
          emptyMessage="No events yet for this restaurant."
          hideRestaurantLink
          restaurantName={row.name}
        />
      </CollapsibleCard>
    </div>
  );
}
