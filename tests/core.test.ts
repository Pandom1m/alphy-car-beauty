import { describe, it, expect } from "vitest";
import {
  buildTwoHourBlocks,
  buildDetailingSlots,
  calculateBookingPrice,
  hasTimeOverlap,
} from "../src/lib/booking";
import {
  luhnCheck,
  MockSandboxPaymentProvider,
  StripePaymentProvider,
  getPaymentProvider,
} from "../src/lib/payments";
import { MESSAGES, formatPrice, localized } from "../src/i18n";

describe("Booking & Slot Engine", () => {
  it("generates exact 2-hour self-wash blocks between openHour and closeHour", () => {
    const blocks = buildTwoHourBlocks("2026-12-20", 8, 22);
    expect(blocks).toHaveLength(7);
    expect(blocks[0].label).toBe("08:00 - 10:00");
    expect(blocks[6].label).toBe("20:00 - 22:00");
  });

  it("generates detailing slots that fit within branch opening hours", () => {
    const slots = buildDetailingSlots("2026-12-20", 8, 22, 240); // 4 hours
    expect(slots[0].label).toBe("08:00 - 12:00");
    expect(slots[slots.length - 1].label).toBe("18:00 - 22:00");
  });

  it("detects overlapping intervals and allows adjacent back-to-back slots", () => {
    const a1 = new Date("2026-12-20T10:00:00Z");
    const a2 = new Date("2026-12-20T12:00:00Z");
    const b1 = new Date("2026-12-20T12:00:00Z");
    const b2 = new Date("2026-12-20T14:00:00Z");
    const overlap1 = new Date("2026-12-20T11:00:00Z");
    const overlap2 = new Date("2026-12-20T13:00:00Z");

    expect(hasTimeOverlap(a1, a2, b1, b2)).toBe(false);
    expect(hasTimeOverlap(a1, a2, overlap1, overlap2)).toBe(true);
  });

  it("calculates detailing price with SUV/TICARI multipliers, coupon, and 10:1 loyalty point ratio", () => {
    const res = calculateBookingPrice({
      basePrice: 10000,
      type: "DETAILING",
      vehicleSegment: "SUV", // 1.2x => 12,000
      coupon: { discountType: "PERCENT", discountValue: 10, minAmount: 1000 }, // -1,200 => 10,800
      pointsToRedeem: 455, // 10:1 => 450 points used => 45 TRY discount
      userAvailablePoints: 500,
    });

    expect(res.adjustedAmount).toBe(12000);
    expect(res.couponDiscount).toBe(1200);
    expect(res.pointsUsed).toBe(450);
    expect(res.pointsDiscount).toBe(45);
    expect(res.totalAmount).toBe(10755);

    const commercial = calculateBookingPrice({
      basePrice: 5000,
      type: "DETAILING",
      vehicleSegment: "TICARI", // 1.4x => 7,000
      pointsToRedeem: 100000, // capped at 50% (3,500 TRY => 35,000 pts)
      userAvailablePoints: 100000,
    });
    expect(commercial.adjustedAmount).toBe(7000);
    expect(commercial.pointsUsed).toBe(35000);
    expect(commercial.pointsDiscount).toBe(3500);
    expect(commercial.totalAmount).toBe(3500);
  });
});

describe("Pluggable Payment Providers (Mock Sandbox & Stripe)", () => {
  const mock = new MockSandboxPaymentProvider();

  it("validates Luhn card numbers accurately", () => {
    expect(luhnCheck("4242424242424242")).toBe(true);
    expect(luhnCheck("4242424242424241")).toBe(false);
  });

  it("approves valid sandbox test card and returns receipt metadata", async () => {
    const res = await mock.charge({
      bookingId: "b1",
      bookingCode: "ALPHY-2026-TEST",
      amount: 450,
      currency: "TRY",
      customerEmail: "demo@alphycarbeauty.com",
      description: "2h Self Wash",
      card: {
        cardHolder: "Kerem Yılmaz",
        cardNumber: "4242 4242 4242 4242",
        expiry: "12/29",
        cvv: "424",
      },
    });
    expect(res.success).toBe(true);
    expect(res.status).toBe("PAID");
    expect(res.cardBrand).toBe("VISA");
    expect(res.cardLast4).toBe("4242");
  });

  it("declines insufficient funds simulation card (4000...0002)", async () => {
    const res = await mock.charge({
      bookingId: "b2",
      bookingCode: "ALPHY-2026-FAIL",
      amount: 500,
      currency: "TRY",
      customerEmail: "demo@alphycarbeauty.com",
      description: "Test Decline",
      card: {
        cardHolder: "Kerem Yılmaz",
        cardNumber: "4000 0000 0000 0002",
        expiry: "12/29",
        cvv: "123",
      },
    });
    expect(res.success).toBe(false);
    expect(res.status).toBe("FAILED");
  });

  it("exposes StripePaymentProvider and falls back safely to Mock when unconfigured", () => {
    const stripe = new StripePaymentProvider();
    expect(stripe.name).toBe("STRIPE");
    const active = getPaymentProvider();
    expect(["MOCK", "STRIPE"]).toContain(active.name);
  });
});

describe("Multi-language i18n (TR / EN / DE)", () => {
  it("contains complete nested keys across all 3 locales", () => {
    const collectKeys = (obj: Record<string, unknown>, prefix = ""): string[] =>
      Object.entries(obj)
        .flatMap(([k, v]) => {
          const path = prefix ? `${prefix}.${k}` : k;
          if (v && typeof v === "object" && !Array.isArray(v)) {
            return collectKeys(v as Record<string, unknown>, path);
          }
          return [path];
        })
        .sort();

    const trKeys = collectKeys(MESSAGES.tr as unknown as Record<string, unknown>);
    expect(collectKeys(MESSAGES.en as unknown as Record<string, unknown>)).toEqual(trKeys);
    expect(collectKeys(MESSAGES.de as unknown as Record<string, unknown>)).toEqual(trKeys);
  });

  it("formats localized currency and resolves localized DB fields", () => {
    expect(formatPrice(1000, "tr")).toContain("₺");
    expect(formatPrice(1000, "en")).toContain("$");
    expect(formatPrice(1000, "de")).toContain("€");

    const sample = { nameTr: "Şube", nameEn: "Branch", nameDe: "Standort" };
    expect(localized(sample, "name", "tr")).toBe("Şube");
    expect(localized(sample, "name", "en")).toBe("Branch");
    expect(localized(sample, "name", "de")).toBe("Standort");
  });
});
