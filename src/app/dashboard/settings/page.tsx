"use client";

import React, { useState } from "react";
import {
  Store,
  Clock,
  Truck,
  CheckCircle2,
  Volume2,
  Globe,
  ExternalLink,
  Smartphone,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { DEFAULT_OPERATING_HOURS } from "@/lib/defaults";
import { api } from "@/lib/api";
import {
  RESTAURANT_FACEBOOK_URL,
  RESTAURANT_INSTAGRAM_URL,
  RESTAURANT_MAPS_URL,
} from "@/lib/restaurant-links";

const DAY_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function normalizeHours(
  hours: typeof DEFAULT_OPERATING_HOURS
): typeof DEFAULT_OPERATING_HOURS {
  const source =
    hours && Object.keys(hours).length > 0 ? hours : DEFAULT_OPERATING_HOURS;
  const ordered: typeof DEFAULT_OPERATING_HOURS = {};
  for (const day of DAY_ORDER) {
    ordered[day] = source[day] ?? DEFAULT_OPERATING_HOURS[day];
  }
  return ordered;
}

export default function SettingsPage() {
  const { restaurant } = useRestaurant();
  return <SettingsForm key={restaurant.id || "pending"} />;
}

function SettingsForm() {
  const {
    restaurant,
    updateRestaurantSettings,
    toggleRestaurantOnline,
    isSoundEnabled,
    toggleSound,
    playOrderBell,
  } = useRestaurant();

  const [name, setName] = useState(restaurant.name);
  const [phone, setPhone] = useState(restaurant.phone);
  const [email, setEmail] = useState(restaurant.email);
  const [address, setAddress] = useState(restaurant.address);
  const [website, setWebsite] = useState(restaurant.website);
  const [facebookUrl, setFacebookUrl] = useState(
    restaurant.facebook_url || RESTAURANT_FACEBOOK_URL
  );
  const [instagramUrl, setInstagramUrl] = useState(
    restaurant.instagram_url || RESTAURANT_INSTAGRAM_URL
  );
  const [mapsUrl, setMapsUrl] = useState(
    restaurant.maps_url || RESTAURANT_MAPS_URL
  );
  const [deliveryFee, setDeliveryFee] = useState(restaurant.delivery_fee);
  const [minOrder, setMinOrder] = useState(restaurant.min_order_amount);
  const [radiusKm, setRadiusKm] = useState(restaurant.delivery_radius_km);
  const [taxRate, setTaxRate] = useState(restaurant.tax_rate);
  const [digitalTaxRate, setDigitalTaxRate] = useState(
    restaurant.digital_tax_rate
  );
  const [prepTime, setPrepTime] = useState(restaurant.estimated_prep_time_minutes);
  const [androidApkUrl, setAndroidApkUrl] = useState(
    restaurant.android_apk_url || ""
  );
  const [androidAppVersion, setAndroidAppVersion] = useState(
    restaurant.android_app_version || ""
  );
  const [androidPackageName, setAndroidPackageName] = useState(
    restaurant.android_package_name || ""
  );
  const [apkUploading, setApkUploading] = useState(false);
  const [apkError, setApkError] = useState<string | null>(null);
  const [hours, setHours] = useState(() =>
    normalizeHours(restaurant.operating_hours)
  );
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleHourToggle = (day: string) => {
    setHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        is_closed: !prev[day].is_closed,
      },
    }));
  };

  const handleHourChange = (
    day: string,
    field: "open" | "close",
    val: string
  ) => {
    setHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: val,
      },
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateRestaurantSettings({
      name,
      phone,
      email,
      address,
      website,
      facebook_url: facebookUrl,
      instagram_url: instagramUrl,
      maps_url: mapsUrl,
      delivery_fee: Number(deliveryFee),
      min_order_amount: Number(minOrder),
      delivery_radius_km: Number(radiusKm),
      tax_rate: Number(taxRate),
      digital_tax_rate: Number(digitalTaxRate),
      estimated_prep_time_minutes: Number(prepTime),
      operating_hours: hours,
      android_apk_url: androidApkUrl.trim(),
      android_app_version: androidAppVersion.trim(),
      android_package_name: androidPackageName.trim(),
    });

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleApkUpload = async (file: File | null) => {
    if (!file || !restaurant.id) return;
    setApkUploading(true);
    setApkError(null);
    try {
      const result = (await api.uploadRestaurantAndroidApk(restaurant.slug || restaurant.id, {
        file,
        version: androidAppVersion.trim() || undefined,
        package_name: androidPackageName.trim() || undefined,
      })) as {
        android_apk_url: string;
        android_app_version: string;
        android_package_name: string;
      };
      setAndroidApkUrl(result.android_apk_url || "");
      setAndroidAppVersion(result.android_app_version || androidAppVersion);
      setAndroidPackageName(result.android_package_name || androidPackageName);
      updateRestaurantSettings({
        android_apk_url: result.android_apk_url || "",
        android_app_version: result.android_app_version || androidAppVersion,
        android_package_name: result.android_package_name || androidPackageName,
      });
    } catch (err) {
      setApkError(err instanceof Error ? err.message : "APK upload failed");
    } finally {
      setApkUploading(false);
    }
  };

  const inputClass =
    "w-full px-3.5 py-2 rounded-xl bg-white border border-[#E9DED5] text-sm text-[#2B1A15] focus:outline-none focus:border-[#D9A51C] focus:ring-1 focus:ring-[#D9A51C]";

  return (
    <div className="max-w-4xl space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black tracking-tight text-[#3A2018]">
            Restaurant Profile & Operational Settings
          </h1>
          <p className="text-xs text-[#806D63]">
            Configure delivery coverage, operating hours, tax rates, and kitchen alerts
          </p>
        </div>

        {savedSuccess && (
          <div className="flex animate-in fade-in items-center gap-2 rounded-xl border border-[#4D8A35]/30 bg-[#4D8A35]/15 px-3 py-1.5 text-xs font-bold text-[#4D8A35] duration-200">
            <CheckCircle2 className="h-4 w-4" />
            <span>Settings saved successfully!</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="dashboard-stagger space-y-6">
        {/* Store Active Toggle Box */}
        <div className="dashboard-card flex items-center justify-between p-5 transition hover:border-[#D9A51C]/35">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`w-3 h-3 rounded-full ${
                  restaurant.is_active ? "bg-[#4D8A35] animate-pulse" : "bg-[#D9362B]"
                }`}
              ></span>
              <h3 className="font-bold text-[#2B1A15] text-sm">
                Accept Online Orders
              </h3>
            </div>
            <p className="text-xs text-[#806D63]">
              When switched off, customers on mobile and web are notified that the kitchen is temporarily closed.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleRestaurantOnline}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              restaurant.is_active
                ? "bg-[#4D8A35] text-white"
                : "bg-[#D9362B]/15 text-[#D9362B] border border-[#D9362B]/40"
            }`}
          >
            {restaurant.is_active ? "Kitchen Open" : "Orders Paused"}
          </button>
        </div>

        {/* General Store Info */}
        <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#3A2018] flex items-center gap-2">
            <Store className="w-4 h-4 text-[#D9A51C]" />
            General Restaurant Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Restaurant Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Primary Contact Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
              Physical Street Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <h4 className="text-xs font-bold text-[#3A2018] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#D9A51C]" />
                Official Pages
              </h4>
              <p className="text-[10px] text-[#806D63] mt-0.5">
                Public links shown in the brand bar and customer-facing pages
              </p>
            </div>

            {(
              [
                {
                  label: "Facebook Page",
                  value: facebookUrl,
                  set: setFacebookUrl,
                  placeholder: RESTAURANT_FACEBOOK_URL,
                  fallback: RESTAURANT_FACEBOOK_URL,
                },
                {
                  label: "Instagram Profile",
                  value: instagramUrl,
                  set: setInstagramUrl,
                  placeholder: RESTAURANT_INSTAGRAM_URL,
                  fallback: RESTAURANT_INSTAGRAM_URL,
                },
                {
                  label: "Google Maps Location",
                  value: mapsUrl,
                  set: setMapsUrl,
                  placeholder: RESTAURANT_MAPS_URL,
                  fallback: RESTAURANT_MAPS_URL,
                },
                {
                  label: "Official Website (optional)",
                  value: website,
                  set: setWebsite,
                  placeholder: "https://thefoodieslounge.com",
                  fallback: "",
                },
              ] as const
            ).map((field) => {
              const openHref = field.value || field.fallback;
              return (
                <div key={field.label}>
                  <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                    {field.label}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder={field.placeholder}
                      className={`${inputClass} font-mono text-xs`}
                    />
                    {openHref ? (
                      <a
                        href={openHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#3A2018] border border-[#E9DED5] text-xs font-semibold transition-colors"
                        title={`Open ${field.label}`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </a>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EDE4]/60 text-[#806D63] border border-[#E9DED5] text-xs font-semibold cursor-not-allowed">
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery & Tax Parameters */}
        <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#3A2018] flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#D9A51C]" />
            Delivery, Fees & Tax Rates
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Delivery Fee (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Minimum Order (PKR)
              </label>
              <input
                type="number"
                min={0}
                value={minOrder}
                onChange={(e) => setMinOrder(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Delivery Radius (KM)
              </label>
              <input
                type="number"
                min={1}
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Cash / Standard Tax (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Digital Payment Tax (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={digitalTaxRate}
                onChange={(e) => setDigitalTaxRate(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Default Kitchen Prep Time (Minutes)
              </label>
              <input
                type="number"
                min={5}
                value={prepTime}
                onChange={(e) => setPrepTime(Number(e.target.value))}
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <p className="text-[10px] text-[#806D63] leading-relaxed">
            Punjab Revenue Authority (PRA) — Punjab Sales Tax on Services Act
            2012. Restaurant & food bills: <strong className="font-semibold text-[#3A2018]">16%</strong> on
            cash; <strong className="font-semibold text-[#3A2018]">8%</strong> on
            digital payments (card, wallet, QR). Standard rate for most other
            taxable services is 16%.
          </p>
        </div>

        {/* Android guest app */}
        <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#3A2018] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#D9A51C]" />
            Android guest app
          </h3>
          <p className="text-xs text-[#806D63]">
            Each restaurant has its own APK (or Play Store URL). The guest site
            App menu appears only when a download URL is set.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                APK / store URL
              </label>
              <input
                type="url"
                value={androidApkUrl}
                onChange={(e) => setAndroidApkUrl(e.target.value)}
                placeholder="https://…/app.apk or Play Store link"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                App version
              </label>
              <input
                type="text"
                value={androidAppVersion}
                onChange={(e) => setAndroidAppVersion(e.target.value)}
                placeholder="1.2.0"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#2B1A15] mb-1">
                Package name
              </label>
              <input
                type="text"
                value={androidPackageName}
                onChange={(e) => setAndroidPackageName(e.target.value)}
                placeholder="com.servora.yourrestaurant"
                className={inputClass}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-3 py-2 text-xs font-bold text-[#3A2018] hover:bg-[#E9DED5]">
              <input
                type="file"
                accept=".apk,application/vnd.android.package-archive"
                className="hidden"
                disabled={apkUploading || !restaurant.id}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  void handleApkUpload(file);
                }}
              />
              {apkUploading ? "Uploading…" : "Upload APK"}
            </label>
            {androidApkUrl ? (
              <a
                href={androidApkUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3A2018] underline-offset-2 hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open public download
              </a>
            ) : null}
          </div>
          {apkError ? (
            <p className="text-xs font-semibold text-[#D9362B]">{apkError}</p>
          ) : null}
        </div>

        {/* Operating Hours Table */}
        <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-[#3A2018] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#D9A51C]" />
            Weekly Operating Hours
          </h3>

          <div className="divide-y divide-[#E9DED5]">
            {DAY_ORDER.map((day) => {
              const config = hours[day] ?? DEFAULT_OPERATING_HOURS[day];
              return (
              <div
                key={day}
                className="py-2.5 flex items-center justify-between text-xs"
              >
                <div className="w-28 font-semibold text-[#2B1A15]">{day}</div>

                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    disabled={config.is_closed}
                    value={config.open}
                    onChange={(e) => handleHourChange(day, "open", e.target.value)}
                    className="px-2 py-1 rounded-lg bg-white border border-[#E9DED5] text-[#2B1A15] disabled:opacity-40"
                  />
                  <span className="text-[#806D63]">to</span>
                  <input
                    type="time"
                    disabled={config.is_closed}
                    value={config.close}
                    onChange={(e) => handleHourChange(day, "close", e.target.value)}
                    className="px-2 py-1 rounded-lg bg-white border border-[#E9DED5] text-[#2B1A15] disabled:opacity-40"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleHourToggle(day)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    config.is_closed
                      ? "bg-[#D9362B]/15 text-[#D9362B] border border-[#D9362B]/30"
                      : "bg-[#F5EDE4] text-[#3A2018] hover:bg-[#E9DED5]"
                  }`}
                >
                  {config.is_closed ? "Closed" : "Open"}
                </button>
              </div>
              );
            })}
          </div>
        </div>

        {/* Audio Alerts Test Box */}
        <div className="p-5 rounded-3xl bg-white border border-[#E9DED5] shadow-sm flex items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="text-xs font-bold text-[#2B1A15] flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[#D9A51C]" />
              Incoming Order Bell Chime
            </h4>
            <p className="text-xs text-[#806D63]">
              Plays acoustic service bell when a customer places an order via mobile or web
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={playOrderBell}
              className="px-3 py-1.5 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#3A2018] border border-[#E9DED5] text-xs font-semibold"
            >
              Test Bell Sound
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                isSoundEnabled
                  ? "bg-[#3A2018] text-white"
                  : "bg-[#F5EDE4] text-[#806D63]"
              }`}
            >
              {isSoundEnabled ? "Sound ON" : "Sound Muted"}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-2xl bg-[#3A2018] hover:bg-[#4A2A20] text-white font-bold text-sm active:scale-95 transition-all"
          >
            Save Restaurant Changes
          </button>
        </div>
      </form>
    </div>
  );
}
