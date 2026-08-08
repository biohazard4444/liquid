export interface SlotInfo {
  time: string;          // "09:00"
  booked: number;
  limit: number;
  status: "available" | "full" | "past" | "too_soon";
}

export interface SlotAvailabilityResponse {
  date: string;          // "2026-07-30"
  slots: SlotInfo[];
  showOccupancy: boolean; // false when limit is effectively unlimited
}
