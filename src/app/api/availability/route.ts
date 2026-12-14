import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildDetailingSlots, buildTwoHourBlocks, hasTimeOverlap } from "@/lib/booking";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const branchId = searchParams.get("branchId");
  const date = searchParams.get("date"); // YYYY-MM-DD
  const type = (searchParams.get("type") || "SELF_WASH").toUpperCase();
  const serviceId = searchParams.get("serviceId");

  if (!branchId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "branchId and date (YYYY-MM-DD) are required" },
      { status: 400 }
    );
  }

  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    include: {
      washBays: { where: { isActive: true }, orderBy: { code: "asc" } },
    },
  });

  if (!branch) {
    return NextResponse.json({ error: "Branch not found" }, { status: 404 });
  }

  const dayStart = new Date(`${date}T00:00:00`);
  const dayEnd = new Date(`${date}T23:59:59`);

  const existingBookings = await prisma.booking.findMany({
    where: {
      branchId: branch.id,
      type,
      status: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS"] },
      startTime: { gte: dayStart, lte: dayEnd },
    },
    select: {
      id: true,
      washBayId: true,
      startTime: true,
      endTime: true,
    },
  });

  if (type === "SELF_WASH") {
    const blocks = buildTwoHourBlocks(date, branch.openHour, branch.closeHour);
    const bays = branch.washBays.map((bay) => {
      const slots = blocks.map((block) => {
        const bStart = new Date(block.startIso);
        const bEnd = new Date(block.endIso);
        const isBooked = existingBookings.some(
          (eb) => eb.washBayId === bay.id && hasTimeOverlap(bStart, bEnd, eb.startTime, eb.endTime)
        );
        return {
          ...block,
          available: !isBooked,
        };
      });
      return {
        ...bay,
        slots,
      };
    });

    return NextResponse.json({
      branchId: branch.id,
      date,
      type: "SELF_WASH",
      bays,
    });
  }

  // DETAILING availability (2 parallel detailing bays per branch)
  let durationMinutes = 180;
  if (serviceId) {
    const svc = await prisma.service.findUnique({ where: { id: serviceId } });
    if (svc) durationMinutes = svc.durationMinutes;
  }

  const rawSlots = buildDetailingSlots(date, branch.openHour, branch.closeHour, durationMinutes);
  const slots = rawSlots.map((slot) => {
    const sStart = new Date(slot.startIso);
    const sEnd = new Date(slot.endIso);
    const overlapCount = existingBookings.filter((eb) =>
      hasTimeOverlap(sStart, sEnd, eb.startTime, eb.endTime)
    ).length;
    return {
      ...slot,
      remainingCapacity: Math.max(0, 2 - overlapCount),
      available: overlapCount < 2,
    };
  });

  return NextResponse.json({
    branchId: branch.id,
    date,
    type: "DETAILING",
    durationMinutes,
    slots,
  });
}
