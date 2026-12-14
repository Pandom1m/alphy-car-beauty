import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updateBranchSchema = z.object({
  city: z.string().min(2).max(60).optional(),
  country: z.string().min(2).max(60).optional(),
  nameTr: z.string().min(2).max(120).optional(),
  nameEn: z.string().min(2).max(120).optional(),
  nameDe: z.string().min(2).max(120).optional(),
  descTr: z.string().min(2).max(500).optional(),
  descEn: z.string().min(2).max(500).optional(),
  descDe: z.string().min(2).max(500).optional(),
  address: z.string().min(4).max(250).optional(),
  phone: z.string().min(5).max(40).optional(),
  email: z.string().email().optional(),
  openHour: z.coerce.number().int().min(0).max(23).optional(),
  closeHour: z.coerce.number().int().min(1).max(24).optional(),
  imageUrl: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const branch = await prisma.branch.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: {
      washBays: { where: { isActive: true }, orderBy: { code: "asc" } },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!branch) {
    return NextResponse.json({ error: "Branch not found" }, { status: 404 });
  }

  let eligibleBookings: { id: string; bookingCode: string; startTime: Date }[] = [];
  if (user) {
    eligibleBookings = await prisma.booking.findMany({
      where: {
        userId: user.id,
        branchId: branch.id,
        status: "COMPLETED",
        review: null,
      },
      select: { id: true, bookingCode: true, startTime: true },
      orderBy: { startTime: "desc" },
    });
  }

  const reviewCount = branch.reviews.length;
  const avgRating =
    reviewCount > 0
      ? Math.round((branch.reviews.reduce((a, r) => a + r.rating, 0) / reviewCount) * 10) / 10
      : 5.0;

  return NextResponse.json({
    branch: { ...branch, reviewCount, avgRating },
    eligibleBookings,
  });
}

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
  const parsed = updateBranchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const branch = await prisma.branch.update({
    where: { id },
    data: parsed.data,
    include: { washBays: true },
  });
  return NextResponse.json({ branch });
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
  await prisma.branch.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
