import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  calculateBookingPrice,
  checkSlotConflict,
  generateBookingCode,
  normalizeBodyType,
} from "@/lib/booking";
import { getPaymentProvider } from "@/lib/payments";

const createBookingSchema = z.object({
  branchId: z.string().min(1),
  type: z.enum(["SELF_WASH", "DETAILING"]),
  washBayId: z.string().optional().nullable(),
  serviceId: z.string().optional().nullable(),
  vehicleId: z.string().optional().nullable(),
  vehicleSegment: z.string().optional().nullable(),
  confirmDuplicateVehicle: z.boolean().optional().default(false),
  startTime: z.string().datetime(),
  couponCode: z.string().optional().nullable(),
  pointsToRedeem: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(400).optional().nullable(),
  card: z
    .object({
      cardHolder: z.string().min(2),
      cardNumber: z.string().min(13),
      expiry: z.string().min(5),
      cvv: z.string().min(3),
    })
    .optional(),
  stripePaymentIntentId: z.string().optional(),
});

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope");
  const isAdminScope = scope === "admin" && user.role === "ADMIN";

  const bookings = await prisma.booking.findMany({
    where: isAdminScope ? {} : { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
      branch: true,
      vehicle: true,
      washBay: true,
      service: true,
      coupon: true,
      payment: true,
      review: true,
    },
  });

  return NextResponse.json({ bookings });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const branch = await prisma.branch.findUnique({ where: { id: d.branchId } });
    if (!branch || !branch.isActive) {
      return NextResponse.json({ error: "Branch not found" }, { status: 404 });
    }

    let basePrice = 0;
    let durationMinutes = 120;
    let description = "";

    if (d.type === "SELF_WASH") {
      if (!d.washBayId) {
        return NextResponse.json({ error: "Wash bay is required" }, { status: 400 });
      }
      const bay = await prisma.washBay.findUnique({ where: { id: d.washBayId } });
      if (!bay || bay.branchId !== branch.id || !bay.isActive) {
        return NextResponse.json({ error: "Wash bay not found in branch" }, { status: 404 });
      }
      basePrice = bay.priceTwoHours;
      durationMinutes = 120;
      description = `2h Self-Wash — ${bay.nameEn} @ ${branch.nameEn}`;
    } else {
      if (!d.serviceId) {
        return NextResponse.json({ error: "Service package is required" }, { status: 400 });
      }
      const service = await prisma.service.findUnique({ where: { id: d.serviceId } });
      if (!service || !service.isActive) {
        return NextResponse.json({ error: "Service not found" }, { status: 404 });
      }
      basePrice = service.basePrice;
      durationMinutes = service.durationMinutes;
      description = `${service.nameEn} @ ${branch.nameEn}`;
    }

    const startTime = new Date(d.startTime);
    const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

    // Check slot conflict before charging!
    const conflict = await checkSlotConflict({
      branchId: branch.id,
      type: d.type,
      washBayId: d.washBayId,
      startTime,
      endTime,
    });

    if (conflict.conflict) {
      return NextResponse.json({ error: conflict.reason }, { status: 409 });
    }

    // Optional vehicle check + active booking duplicate guard
    let resolvedSegment = normalizeBodyType(d.vehicleSegment);
    if (d.vehicleId) {
      const vehicle = await prisma.vehicle.findUnique({ where: { id: d.vehicleId } });
      if (!vehicle || vehicle.userId !== user.id) {
        return NextResponse.json({ error: "Selected vehicle not found" }, { status: 404 });
      }
      if (!resolvedSegment) {
        resolvedSegment = normalizeBodyType(vehicle.segment);
      }

      // Check if this vehicle already has an active upcoming booking
      const existingVehicleBookings = await prisma.booking.findMany({
        where: {
          vehicleId: vehicle.id,
          userId: user.id,
          status: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS"] },
          endTime: { gt: new Date() },
        },
        include: {
          branch: { select: { nameTr: true, nameEn: true, nameDe: true } },
          service: { select: { nameTr: true, nameEn: true, nameDe: true } },
          washBay: { select: { nameTr: true, nameEn: true, nameDe: true } },
        },
        orderBy: { startTime: "asc" },
      });

      if (existingVehicleBookings.length > 0 && !d.confirmDuplicateVehicle) {
        return NextResponse.json(
          {
            code: "VEHICLE_HAS_ACTIVE_BOOKING",
            error:
              "Bu araç için zaten aktif bir randevu bulunuyor. Devam etmek için onay vermeniz gerekir.",
            existingBookings: existingVehicleBookings,
          },
          { status: 409 }
        );
      }
    }

    // For DETAILING, body type (BINEK / SUV / PICKUP / TICARI) is strictly required
    if (d.type === "DETAILING" && !resolvedSegment) {
      return NextResponse.json(
        {
          error:
            "Pasta cila ve detailing hizmetleri için kasa tipi (Binek, SUV, Pickup veya Ticari) seçimi zorunludur.",
        },
        { status: 400 }
      );
    }

    const vehicleSegment: string | null = resolvedSegment;

    // Optional coupon validation
    let validCoupon = null;
    if (d.couponCode && d.couponCode.trim()) {
      const found = await prisma.coupon.findUnique({
        where: { code: d.couponCode.trim().toUpperCase() },
      });
      if (
        found &&
        found.isActive &&
        found.usedCount < found.maxUses &&
        (!found.expiresAt || found.expiresAt.getTime() > Date.now())
      ) {
        validCoupon = found;
      } else {
        return NextResponse.json({ error: "Coupon code is invalid or expired" }, { status: 400 });
      }
    }

    const pricing = calculateBookingPrice({
      basePrice,
      type: d.type,
      vehicleSegment,
      coupon: validCoupon,
      pointsToRedeem: d.pointsToRedeem,
      userAvailablePoints: user.loyaltyPoints,
    });

    if (validCoupon && pricing.adjustedAmount < validCoupon.minAmount) {
      return NextResponse.json(
        { error: `Minimum order amount for this coupon is ${validCoupon.minAmount} TRY` },
        { status: 400 }
      );
    }

    const bookingCode = generateBookingCode();
    const provider = getPaymentProvider();

    const chargeRes = await provider.charge({
      bookingId: bookingCode,
      bookingCode,
      amount: pricing.totalAmount,
      currency: "TRY",
      customerEmail: user.email,
      description,
      card: d.card,
      stripePaymentIntentId: d.stripePaymentIntentId,
    });

    if (!chargeRes.success) {
      return NextResponse.json(
        {
          error: chargeRes.errorMessage || "Payment declined",
          paymentStatus: chargeRes.status,
        },
        { status: 402 }
      );
    }

    // Persist booking, payment, coupon usage, and deducted loyalty points in a transaction
    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          bookingCode,
          userId: user.id,
          branchId: branch.id,
          vehicleId: d.vehicleId || null,
          vehicleSegment: vehicleSegment,
          type: d.type,
          washBayId: d.type === "SELF_WASH" ? d.washBayId || null : null,
          serviceId: d.type === "DETAILING" ? d.serviceId || null : null,
          startTime,
          endTime,
          status: chargeRes.status === "PAID" ? "CONFIRMED" : "PENDING",
          baseAmount: pricing.adjustedAmount,
          discountAmount: pricing.couponDiscount,
          pointsUsed: pricing.pointsUsed,
          totalAmount: pricing.totalAmount,
          couponId: validCoupon?.id || null,
          notes: d.notes?.trim() || null,
          payment: {
            create: {
              provider: chargeRes.provider,
              providerTxId: chargeRes.providerTxId,
              status: chargeRes.status,
              amount: pricing.totalAmount,
              currency: "TRY",
              cardLast4: chargeRes.cardLast4 || null,
              cardBrand: chargeRes.cardBrand || null,
              receiptJson: JSON.stringify(chargeRes.receipt),
              paidAt: chargeRes.status === "PAID" ? new Date() : null,
            },
          },
        },
        include: {
          branch: true,
          vehicle: true,
          washBay: true,
          service: true,
          payment: true,
        },
      });

      if (validCoupon) {
        await tx.coupon.update({
          where: { id: validCoupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (pricing.pointsUsed > 0) {
        await tx.user.update({
          where: { id: user.id },
          data: { loyaltyPoints: { decrement: pricing.pointsUsed } },
        });
      }

      return created;
    });

    return NextResponse.json(
      {
        booking,
        pricing,
        clientSecret: chargeRes.clientSecret,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Booking POST error:", err);
    return NextResponse.json({ error: "Failed to create booking" }, { status: 500 });
  }
}
