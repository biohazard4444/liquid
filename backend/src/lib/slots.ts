import type { PrismaClient, Prisma } from "@prisma/client";
import { SLOT_CONFIG, type AllowedStep } from "../config/slots.js";

// ─── Types ──────────────────────────────────────────────────────────────────

interface SlotInfo {
  time: string;          // "09:00"
  booked: number;
  limit: number;
  status: "available" | "full" | "past" | "too_soon";
}

interface SlotAvailabilityResult {
  date: string;
  slots: SlotInfo[];
  showOccupancy: boolean;
}

// ─── Slot Generation ────────────────────────────────────────────────────────

export function generateSlotTimes(stepMinutes: number): string[] {
  const { start, end } = SLOT_CONFIG.workingHours;
  const slots: string[] = [];

  for (let hour = start; hour < end; hour += stepMinutes / 60) {
    const h = Math.floor(hour);
    const m = Math.round((hour - h) * 60);
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }

  return slots;
}

// ─── Date Helpers ───────────────────────────────────────────────────────────

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getTodayAt(timezone: string): Date {
  // For simplicity, use server time. In production, use a timezone library.
  return startOfDay(new Date());
}

function parseSlotDateTime(dateStr: string, timeStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  const [hours, minutes] = timeStr.split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

// ─── Validation ─────────────────────────────────────────────────────────────

export function validateDateRange(dateStr: string): { valid: boolean; error?: string } {
  const date = parseSlotDateTime(dateStr, "00:00");
  const today = getTodayAt(SLOT_CONFIG.timezone);

  if (date < today) {
    return { valid: false, error: "Дата не может быть в прошлом" };
  }

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + SLOT_CONFIG.maxAdvanceDays);

  if (date > maxDate) {
    return {
      valid: false,
      error: `Дата должна быть от сегодня до ${maxDate.toISOString().slice(0, 10)}`,
    };
  }

  return { valid: true };
}

export function validateLeadTime(dateStr: string, timeStr: string): { valid: boolean; error?: string } {
  const now = new Date();
  const slotStart = parseSlotDateTime(dateStr, timeStr);
  const minLead = new Date(now.getTime() + SLOT_CONFIG.minLeadHours * 60 * 60 * 1000);

  if (slotStart < minLead) {
    return {
      valid: false,
      error: `Минимальное время записи — ${SLOT_CONFIG.minLeadHours} часа вперёд`,
    };
  }
  return { valid: true };
}

// ─── Availability Query ─────────────────────────────────────────────────────

export async function getSlotAvailability(
  prisma: PrismaClient,
  dateStr: string,
  stepMinutes: AllowedStep
): Promise<SlotAvailabilityResult> {
  const slotTimes = generateSlotTimes(stepMinutes);
  const now = new Date();
  const slotDate = parseSlotDateTime(dateStr, "00:00");
  const isToday = startOfDay(now).getTime() === startOfDay(slotDate).getTime();

  // Build time ranges for each slot (1-hour window around each slot start)
  const slotRanges = slotTimes.map((time) => {
    const start = parseSlotDateTime(dateStr, time);
    const end = new Date(start.getTime() + 60 * 60 * 1000); // +1 hour
    return { time, start, end };
  });

  // Query booked counts for all slots at once — use _count to avoid undercounting
  const counts = await prisma.order.groupBy({
    by: ["scheduledStart"],
    _count: { id: true },
    where: {
      status: { notIn: ["CANCELLED"] },
      scheduledStart: {
        gte: slotRanges[0]?.start,
        lt: slotRanges[slotRanges.length - 1]?.end,
      },
    },
  });

  // Map counts by hour
  const bookedByHour = new Map<number, number>();
  for (const row of counts) {
    const hour = row.scheduledStart.getHours();
    bookedByHour.set(hour, (bookedByHour.get(hour) || 0) + row._count.id);
  }

  // Build slot info
  const slots: SlotInfo[] = slotRanges.map(({ time, start }) => {
    const hour = start.getHours();
    const booked = bookedByHour.get(hour) || 0;
    const limit = SLOT_CONFIG.bookingLimit;

    let status: SlotInfo["status"];
    if (booked >= limit) {
      status = "full";
    } else if (isToday && start < now) {
      status = "past";
    } else if (isToday) {
      const minLead = new Date(now.getTime() + SLOT_CONFIG.minLeadHours * 60 * 60 * 1000);
      status = start < minLead ? "too_soon" : "available";
    } else {
      status = "available";
    }

    return { time, booked, limit, status };
  });

  return { date: dateStr, slots, showOccupancy: SLOT_CONFIG.bookingLimit < 100 };
}

// ─── Atomic Slot Check (used inside $transaction) ───────────────────────────

export async function checkSlotAvailable(
  tx: Prisma.TransactionClient,
  dateStr: string,
  timeStr: string,
  override: boolean = false
): Promise<{ available: boolean; booked: number; limit: number }> {
  const start = parseSlotDateTime(dateStr, timeStr);
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  const booked = await tx.order.count({
    where: {
      status: { notIn: ["CANCELLED"] },
      scheduledStart: { gte: start, lt: end },
    },
  });

  const limit = SLOT_CONFIG.bookingLimit;

  return {
    available: override || booked < limit,
    booked,
    limit,
  };
}
