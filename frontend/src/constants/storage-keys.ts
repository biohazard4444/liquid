// Storage keys — single source of truth for sessionStorage/localStorage keys

export const STORAGE_KEYS = {
  AUTH: "liquid_admin_auth",
  ROLE: "liquid_admin_role",
  SORT_BY: "liquid_sort_by",
  SORT_DIR: "liquid_sort_dir",
  CUSTOMER_DATA: "liquid_customer_data",
  CAPTCHA_VERIFIED: "liquid_captcha_verified",
} as const;
