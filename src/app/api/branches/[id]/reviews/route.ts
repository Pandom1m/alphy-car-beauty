import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().min(3).max(800),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const branch = await prisma.branch.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    select: { id: true },
  });
  if (!branch) return NextResponse.json({ error: "Branch not found" }, { status: 404 });

  const reviews = await prisma.branchReview.findMany({
    where: { branchId: branch.id },
    orderBy: { createdAt: "desc" },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ reviews });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const branch = await prisma.branch.findFirst({
    where: { OR: [{ id }, { slug: id }] },
  });
  if (!branch) return NextResponse.json({ error: "Branch not found" }, { status: 404 });

  const body = await req.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: parsed.data.bookingId },
    include: { review: true },
  });

  if (
    !booking ||
    booking.userId !== user.id ||
    booking.branchId !== branch.id ||
    booking.status !== "COMPLETED"
  ) {
    return NextResponse.json(
      { error: "A completed booking at this branch is required to leave a review" },
      { status: 403 }
    );
  }

  if (booking.review) {
    return NextResponse.json({ error: "You have already reviewed this booking" }, { status: 409 });
  }

  const review = await prisma.branchReview.create({
    data: {
      branchId: branch.id,
      userId: user.id,
      bookingId: booking.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment.trim(),
    },
    include: { user: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ review }, { status: 201 });
}
