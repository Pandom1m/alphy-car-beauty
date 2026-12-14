import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const vehicleSchema = z.object({
  brand: z.string().min(1).max(60),
  model: z.string().min(1).max(60),
  year: z.coerce.number().int().min(1950).max(2030),
  plate: z.string().min(2).max(20),
  color: z.string().min(1).max(40),
  segment: z
    .enum(["BINEK", "HATCHBACK", "SEDAN", "COUPE", "SUV", "PICKUP", "TICARI"])
    .default("BINEK"),
  photos: z.array(z.string()).max(10).default([]),
  notes: z.string().max(400).optional().nullable(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vehicles = await prisma.vehicle.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      bookings: {
        where: {
          status: { in: ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED"] },
        },
        orderBy: { startTime: "desc" },
        include: {
          branch: { select: { nameTr: true, nameEn: true, nameDe: true, city: true } },
          service: { select: { nameTr: true, nameEn: true, nameDe: true } },
          washBay: { select: { nameTr: true, nameEn: true, nameDe: true } },
        },
      },
    },
  });

  const now = Date.now();
  const formatted = vehicles.map((v) => ({
    ...v,
    photos: safeParsePhotos(v.photosJson),
    bookings: v.bookings.filter((b) => b.status === "COMPLETED"),
    activeBookings: v.bookings.filter(
      (b) =>
        (b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "IN_PROGRESS") &&
        new Date(b.endTime).getTime() > now
    ),
  }));

  return NextResponse.json({ vehicles: formatted });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = vehicleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: {
        userId: user.id,
        brand: parsed.data.brand.trim(),
        model: parsed.data.model.trim(),
        year: parsed.data.year,
        plate: parsed.data.plate.trim().toUpperCase(),
        color: parsed.data.color.trim(),
        segment: parsed.data.segment,
        photosJson: JSON.stringify(parsed.data.photos),
        notes: parsed.data.notes?.trim() || null,
      },
    });

    return NextResponse.json(
      { vehicle: { ...vehicle, photos: parsed.data.photos } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Vehicle POST error:", err);
    return NextResponse.json({ error: "Failed to add vehicle" }, { status: 500 });
  }
}

function safeParsePhotos(json: string): string[] {
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
