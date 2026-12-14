import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateBaySchema = z.object({
  nameTr: z.string().min(2).max(100).optional(),
  nameEn: z.string().min(2).max(100).optional(),
  nameDe: z.string().min(2).max(100).optional(),
  priceTwoHours: z.coerce.number().min(50).optional(),
  hasFoamCannon: z.boolean().optional(),
  hasVacuum: z.boolean().optional(),
  hasHotWater: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = updateBaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const bay = await prisma.washBay.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ bay });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  await prisma.washBay.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
