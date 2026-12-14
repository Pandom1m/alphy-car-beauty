import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const [totalUsers, totalBookings, totalPosts, paidPayments, statusCounts] =
    await Promise.all([
      prisma.user.count(),
      prisma.booking.count(),
      prisma.post.count(),
      prisma.payment.aggregate({
        where: { status: "PAID" },
        _sum: { amount: true },
      }),
      prisma.booking.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

  return NextResponse.json({
    kpis: {
      totalRevenue: paidPayments._sum.amount ?? 0,
      totalBookings,
      totalUsers,
      totalPosts,
      statusBreakdown: Object.fromEntries(statusCounts.map((s) => [s.status, s._count._all])),
    },
  });
}
