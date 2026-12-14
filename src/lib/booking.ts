import { prisma } from "./prisma";

export type BodyType = "BINEK" | "SUV" | "PICKUP" | "TICARI";

export const VALID_BODY_TYPES: BodyType[] = ["BINEK", "SUV", "PICKUP", "TICARI"];

export const POINTS_PER_TRY = 10; // 10 Sadakat Puanı = 1 TL (1/10)

export const SEGMENT_MULTIPLIERS: Record<string, number> = {
  BINEK: 1.0,
  HATCHBACK: 1.0,
  SEDAN: 1.0,
  COUPE: 1.0,
  SUV: 1.2,
  PICKUP: 1.3,
  TICARI: 1.4,
};

export function normalizeBodyType(segment?: string | null): BodyType | null {
  if (!segment) return null;
  const upper = segment.toUpperCase().trim();
  if (upper === "BINEK" || upper === "SEDAN" || upper === "HATCHBACK" || upper === "COUPE") {
    return "BINEK";
  }
  if (upper === "SUV") return "SUV";
  if (upper === "PICKUP") return "PICKUP";
  if (upper === "TICARI" || upper === "COMMERCIAL" || upper === "VAN") return "TICARI";
  return null;
}

export function getSegmentMultiplier(segment?: string | null): number {
  const normalized = normalizeBodyType(segment);
  if (!normalized) return 1.0;
  return SEGMENT_MULTIPLIERS[normalized] ?? 1.0;
}

export function generateBookingCode(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).substring(2, 4).toUpperCase();
  return `ALPHY-${year}-${rand}${suffix}`;
}

export interface PriceCalculationInput {
  basePrice: number;
  type: "SELF_WASH" | "DETAILING";
  vehicleSegment?: string | null;
  coupon?: {
    discountType: string;
    discountValue: number;
    minAmount: number;
  } | null;
  pointsToRedeem?: number;
  userAvailablePoints?: number;
}

export interface PriceCalculationResult {
  baseAmount: number;
  segmentMultiplier: number;
  adjustedAmount: number;
  couponDiscount: number;
  pointsUsed: number;
  pointsDiscount: number;
  totalAmount: number;
}

export function calculateBookingPrice(input: PriceCalculationInput): PriceCalculationResult {
  const segmentMultiplier =
    input.type === "DETAILING" ? getSegmentMultiplier(input.vehicleSegment) : 1.0;
  const adjustedAmount = Math.round(input.basePrice * segmentMultiplier);

  let couponDiscount = 0;
  if (input.coupon && adjustedAmount >= input.coupon.minAmount) {
    if (input.coupon.discountType === "PERCENT") {
      couponDiscount = Math.round((adjustedAmount * input.coupon.discountValue) / 100);
    } else {
      couponDiscount = Math.round(input.coupon.discountValue);
    }
    couponDiscount = Math.min(couponDiscount, adjustedAmount);
  }

  const afterCoupon = Math.max(0, adjustedAmount - couponDiscount);

  // 10 loyalty points = 1 TRY (1/10 ratio), capped at 50% of afterCoupon
  const maxDiscountTry = Math.floor(afterCoupon * 0.5);
  const maxPointsByCap = maxDiscountTry * POINTS_PER_TRY;
  const availableUsablePoints =
    Math.floor(Math.max(0, input.userAvailablePoints ?? 0) / POINTS_PER_TRY) * POINTS_PER_TRY;
  const requestedUsablePoints =
    Math.floor(Math.max(0, input.pointsToRedeem ?? 0) / POINTS_PER_TRY) * POINTS_PER_TRY;

  const pointsUsed = Math.min(requestedUsablePoints, availableUsablePoints, maxPointsByCap);
  const pointsDiscount = Math.floor(pointsUsed / POINTS_PER_TRY);
  const totalAmount = Math.max(0, afterCoupon - pointsDiscount);

  return {
    baseAmount: input.basePrice,
    segmentMultiplier,
    adjustedAmount,
    couponDiscount,
    pointsUsed,
    pointsDiscount,
    totalAmount,
  };
}

export function hasTimeOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
}

/**
 * Generates 2-hour self-wash blocks from openHour to closeHour for a given date (YYYY-MM-DD).
 */
export function buildTwoHourBlocks(dateStr: string, openHour: number, closeHour: number) {
  const blocks: { startIso: string; endIso: string; label: string }[] = [];
  for (let h = openHour; h + 2 <= closeHour; h += 2) {
    const start = new Date(`${dateStr}T${String(h).padStart(2, "0")}:00:00`);
    const end = new Date(`${dateStr}T${String(h + 2).padStart(2, "0")}:00:00`);
    blocks.push({
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      label: `${String(h).padStart(2, "0")}:00 - ${String(h + 2).padStart(2, "0")}:00`,
    });
  }
  return blocks;
}

/**
 * Generates detailing start-time slots (every 60 min) that fit before closeHour.
 */
export function buildDetailingSlots(
  dateStr: string,
  openHour: number,
  closeHour: number,
  durationMinutes: number
) {
  const slots: { startIso: string; endIso: string; label: string }[] = [];
  const durationHours = durationMinutes / 60;
  for (let h = openHour; h + durationHours <= closeHour; h += 1) {
    const start = new Date(`${dateStr}T${String(h).padStart(2, "0")}:00:00`);
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const endH = String(end.getHours()).padStart(2, "0");
    const endM = String(end.getMinutes()).padStart(2, "0");
    slots.push({
      startIso: start.toISOString(),
      endIso: end.toISOString(),
      label: `${String(h).padStart(2, "0")}:00 - ${endH}:${endM}`,
    });
  }
  return slots;
}

/**
 * Checks if a wash bay or detailing capacity has a conflict in the database.
 */
export async function checkSlotConflict(params: {
  branchId: string;
  type: "SELF_WASH" | "DETAILING";
  washBayId?: string | null;
  startTime: Date;
  endTime: Date;
  excludeBookingId?: string;
}): Promise<{ conflict: boolean; reason?: string }> {
  const activeStatuses = ["PENDING", "CONFIRMED", "IN_PROGRESS"];

  if (params.type === "SELF_WASH") {
    if (!params.washBayId) {
      return { conflict: true, reason: "Wash bay is required for self-wash booking" };
    }
    const overlapping = await prisma.booking.findFirst({
      where: {
        branchId: params.branchId,
        type: "SELF_WASH",
        washBayId: params.washBayId,
        status: { in: activeStatuses },
        ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
        startTime: { lt: params.endTime },
        endTime: { gt: params.startTime },
      },
    });
    if (overlapping) {
      return { conflict: true, reason: "Selected 2-hour wash bay slot is already booked" };
    }
    return { conflict: false };
  }

  // DETAILING: allow up to 2 simultaneous detailing studio stations per branch
  const overlappingCount = await prisma.booking.count({
    where: {
      branchId: params.branchId,
      type: "DETAILING",
      status: { in: activeStatuses },
      ...(params.excludeBookingId ? { id: { not: params.excludeBookingId } } : {}),
      startTime: { lt: params.endTime },
      endTime: { gt: params.startTime },
    },
  });
  if (overlappingCount >= 2) {
    return { conflict: true, reason: "All detailing bays are fully booked at this time" };
  }
  return { conflict: false };
}
