import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateVehicleSchema = z.object({
  brand: z.string().min(1).max(60).optional(),
  model: z.string().min(1).max(60).optional(),
  year: z.coerce.number().int().min(1950).max(2030).optional(),
  plate: z.string().min(2).max(20).optional(),
  color: z.string().min(1).max(40).optional(),
  segment: z
    .enum(["BINEK", "HATCHBACK", "SEDAN", "COUPE", "SUV", "PICKUP", "TICARI"])
    .optional(),
  photos: z.array(z.string()).max(10).optional(),
  notes: z.string().max(400).optional().nullable(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      bookings: {
        orderBy: { startTime: "desc" },
        include: { branch: true, service: true, washBay: true },
      },
    },
  });

  if (!vehicle) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (vehicle.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({
    vehicle: { ...vehicle, photos: JSON.parse(vehicle.photosJson || "[]") },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updateVehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updated = await prisma.vehicle.update({
    where: { id },
    data: {
      ...(parsed.data.brand !== undefined ? { brand: parsed.data.brand.trim() } : {}),
      ...(parsed.data.model !== undefined ? { model: parsed.data.model.trim() } : {}),
      ...(parsed.data.year !== undefined ? { year: parsed.data.year } : {}),
      ...(parsed.data.plate !== undefined ? { plate: parsed.data.plate.trim().toUpperCase() } : {}),
      ...(parsed.data.color !== undefined ? { color: parsed.data.color.trim() } : {}),
      ...(parsed.data.segment !== undefined ? { segment: parsed.data.segment } : {}),
      ...(parsed.data.photos !== undefined ? { photosJson: JSON.stringify(parsed.data.photos) } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes?.trim() || null } : {}),
    },
  });

  return NextResponse.json({
    vehicle: { ...updated, photos: JSON.parse(updated.photosJson || "[]") },
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.vehicle.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.vehicle.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
