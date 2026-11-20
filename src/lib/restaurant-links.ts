/**
 * Fallback public links for the Foodie's Lounge seed tenant
 * when Restaurant.maps_url / social fields are empty.
 * Prefer values from the Restaurant API via tenantLinks().
 */
export const RESTAURANT_MAPS_URL =
  "https://maps.app.goo.gl/ftQdHcoZFtX1iciy5";

export const RESTAURANT_FACEBOOK_URL =
  "https://facebook.com/thefoodieslounge";

export const RESTAURANT_INSTAGRAM_URL =
  "https://instagram.com/thefoodieslounge";

/**
 * @deprecated Prefer Restaurant.android_apk_url via tenantLinks().
 * Kept only for any leftover static references during migration.
 */
export const APP_APK_PATH = "";
