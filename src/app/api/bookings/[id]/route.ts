import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkSlotConflict } from "@/lib/booking";
import { getPaymentProvider } from "@/lib/payments";

const patchBookingSchema = z.object({
  startTime: z.string().datetime().optional(),
  vehicleId: z.string().nullable().optional(),
  notes: z.string().max(400).nullable().optional(),
  status: z
    .enum(["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { branch: true, vehicle: true, washBay: true, service: true, payment: true },
  });
  if (!booking) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (booking.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ booking });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.booking.findUnique({
    where: { id },
    include: { payment: true },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isAdmin = user.role === "ADMIN";
  if (existing.userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};

  // Rescheduling check
  if (parsed.data.startTime) {
    const durationMs = existing.endTime.getTime() - existing.startTime.getTime();
    const nextStart = new Date(parsed.data.startTime);
    const nextEnd = new Date(nextStart.getTime() + durationMs);

    const conflict = await checkSlotConflict({
      branchId: existing.branchId,
      type: existing.type === "SELF_WASH" ? "SELF_WASH" : "DETAILING",
      washBayId: existing.washBayId,
      startTime: nextStart,
      endTime: nextEnd,
      excludeBookingId: existing.id,
    });
    if (conflict.conflict) {
      return NextResponse.json({ error: conflict.reason }, { status: 409 });
    }
    data.startTime = nextStart;
    data.endTime = nextEnd;
  }

  if (parsed.data.vehicleId !== undefined) data.vehicleId = parsed.data.vehicleId;
  if (parsed.data.notes !== undefined) data.notes = parsed.data.notes;

  // Status transitions
  let pointsToAward = 0;
  if (parsed.data.status) {
    if (!isAdmin && parsed.data.status !== "CANCELLED") {
      return NextResponse.json(
        { error: "Only administrators can change status to this state" },
        { status: 403 }
      );
    }
    data.status = parsed.data.status;

    // Award 5% loyalty points once when transitioning to COMPLETED
    if (
      parsed.data.status === "COMPLETED" &&
      existing.status !== "COMPLETED" &&
      existing.pointsAwarded === 0
    ) {
      pointsToAward = Math.max(10, Math.round(existing.totalAmount * 0.05));
      data.pointsAwarded = pointsToAward;
    }
  }

  const isCancelling =
    parsed.data.status === "CANCELLED" && existing.status !== "CANCELLED";

  const updated = await prisma.$transaction(async (tx) => {
    if (pointsToAward > 0) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { loyaltyPoints: { increment: pointsToAward } },
      });
    }

    if (isCancelling && existing.pointsUsed > 0) {
      await tx.user.update({
        where: { id: existing.userId },
        data: { loyaltyPoints: { increment: existing.pointsUsed } },
      });
    }

    if (isCancelling && existing.payment?.status === "PAID") {
      const provider = getPaymentProvider();
      await provider.refund(existing.payment.providerTxId, existing.payment.amount);
      await tx.payment.update({
        where: { id: existing.payment.id },
        data: { status: "REFUNDED" },
      });
    }

    const b = await tx.booking.update({
      where: { id },
      data,
      include: { branch: true, vehicle: true, washBay: true, service: true, payment: true },
    });

    return b;
  });

  return NextResponse.json({ booking: updated, pointsAwarded: pointsToAward });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.booking.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.booking.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
