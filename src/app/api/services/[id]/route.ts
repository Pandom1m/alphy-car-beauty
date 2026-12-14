import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateServiceSchema = z.object({
  nameTr: z.string().min(2).max(120).optional(),
  nameEn: z.string().min(2).max(120).optional(),
  nameDe: z.string().min(2).max(120).optional(),
  descTr: z.string().min(2).max(600).optional(),
  descEn: z.string().min(2).max(600).optional(),
  descDe: z.string().min(2).max(600).optional(),
  basePrice: z.coerce.number().min(100).optional(),
  durationMinutes: z.coerce.number().int().min(30).max(720).optional(),
  isPopular: z.boolean().optional(),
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
  const parsed = updateServiceSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const service = await prisma.service.update({ where: { id }, data: parsed.data });
  return NextResponse.json({ service });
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
  await prisma.service.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
