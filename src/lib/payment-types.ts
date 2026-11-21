export type RestaurantPaymentSettings = {
  jazzcash_enabled: boolean;
  jazzcash_merchant_id: string;
  jazzcash_password_masked: string;
  jazzcash_integrity_salt_masked: string;
  jazzcash_configured: boolean;
  easypaisa_enabled: boolean;
  easypaisa_store_id: string;
  easypaisa_hash_key_masked: string;
  easypaisa_configured: boolean;
  jazzcash_transfer_enabled: boolean;
  jazzcash_account_number: string;
  jazzcash_account_title: string;
  jazzcash_transfer_configured: boolean;
  easypaisa_transfer_enabled: boolean;
  easypaisa_account_number: string;
  easypaisa_account_title: string;
  easypaisa_transfer_configured: boolean;
  available_methods: string[];
  updated_at?: string;
};

export const TRANSFER_PAYMENT_METHODS = new Set([
  "jazzcash_transfer",
  "easypaisa_transfer",
]);

/** Wallet / card prepaid methods (not cash on delivery). */
export const PREPAID_PAYMENT_METHODS = new Set([
  "jazzcash",
  "easypaisa",
  "jazzcash_transfer",
  "easypaisa_transfer",
]);

export function isTransferPaymentMethod(method?: string | null): boolean {
  return Boolean(method && TRANSFER_PAYMENT_METHODS.has(method));
}

export function isPrepaidPaymentMethod(method?: string | null): boolean {
  return Boolean(method && PREPAID_PAYMENT_METHODS.has(method));
}

export function paymentMethodLabel(method?: string | null): string {
  switch (method) {
    case "cod":
      return "Cash on Delivery";
    case "jazzcash":
      return "JazzCash (API)";
    case "easypaisa":
      return "EasyPaisa (API)";
    case "jazzcash_transfer":
      return "JazzCash Transfer";
    case "easypaisa_transfer":
      return "EasyPaisa Transfer";
    default:
      return method || "—";
  }
}
