import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { code, amount } = await req.json();
    if (!code || typeof code !== "string") {
      return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json({ error: "Invalid coupon code" }, { status: 404 });
    }
    if (coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json({ error: "Coupon usage limit reached" }, { status: 400 });
    }
    if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "Coupon has expired" }, { status: 400 });
    }
    if (typeof amount === "number" && amount < coupon.minAmount) {
      return NextResponse.json(
        { error: `Minimum order amount for this coupon is ${coupon.minAmount} TRY` },
        { status: 400 }
      );
    }

    const discountAmount =
      coupon.discountType === "PERCENT"
        ? Math.round(((amount || 0) * coupon.discountValue) / 100)
        : Math.round(coupon.discountValue);

    return NextResponse.json({
      valid: true,
      coupon,
      discountAmount: Math.min(discountAmount, amount || discountAmount),
    });
  } catch {
    return NextResponse.json({ error: "Failed to validate coupon" }, { status: 500 });
  }
}
