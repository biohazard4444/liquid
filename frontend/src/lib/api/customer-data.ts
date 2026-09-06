import { STORAGE_KEYS } from "@/constants/storage-keys";

export interface CustomerData {
  name: string;
  phone: string;
  email: string;
  address: string;
  comment: string;
  telegramUsername?: string;
}

interface StoredCustomerData {
  data: CustomerData;
  savedAt: number;
}

const CUSTOMER_DATA_KEY = STORAGE_KEYS.CUSTOMER_DATA;
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function saveCustomerData(data: CustomerData): void {
  if (typeof window === "undefined") return;
  try {
    const stored: StoredCustomerData = { data, savedAt: Date.now() };
    localStorage.setItem(CUSTOMER_DATA_KEY, JSON.stringify(stored));
  } catch {}
}

export function loadCustomerData(): CustomerData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CUSTOMER_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCustomerData;
    // Support legacy format (plain CustomerData without savedAt)
    if ("savedAt" in parsed && typeof parsed.savedAt === "number") {
      if (Date.now() - parsed.savedAt > TTL_MS) {
        localStorage.removeItem(CUSTOMER_DATA_KEY);
        return null;
      }
      return parsed.data;
    }
    // Legacy format — migrate and return (re-save in new format with TTL)
    const migrated = parsed as unknown as CustomerData;
    const stored: StoredCustomerData = { data: migrated, savedAt: Date.now() };
    localStorage.setItem(CUSTOMER_DATA_KEY, JSON.stringify(stored));
    return migrated;
  } catch {
    return null;
  }
}
