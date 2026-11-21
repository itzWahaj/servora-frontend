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
  available_methods: string[];
  updated_at?: string;
};
