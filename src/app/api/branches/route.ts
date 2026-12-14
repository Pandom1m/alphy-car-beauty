import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createBranchSchema = z.object({
  slug: z.string().min(2).max(80),
  city: z.string().min(2).max(60),
  country: z.string().min(2).max(60).default("Türkiye"),
  nameTr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  nameDe: z.string().min(2).max(120),
  descTr: z.string().min(2).max(500),
  descEn: z.string().min(2).max(500),
  descDe: z.string().min(2).max(500),
  address: z.string().min(4).max(250),
  phone: z.string().min(5).max(40),
  email: z.string().email(),
  openHour: z.coerce.number().int().min(0).max(23).default(8),
  closeHour: z.coerce.number().int().min(1).max(24).default(22),
  lat: z.coerce.number().default(39.889),
  lng: z.coerce.number().default(32.712),
  imageUrl: z.string().min(1).default("https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&q=80&w=1200"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeInactive = searchParams.get("all") === "true";

  const branches = await prisma.branch.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { createdAt: "asc" },
    include: {
      washBays: {
        where: includeInactive ? {} : { isActive: true },
        orderBy: { code: "asc" },
      },
      reviews: {
        select: { rating: true },
      },
    },
  });

  const formatted = branches.map((b) => {
    const reviewCount = b.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Math.round((b.reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount) * 10) / 10
        : 5.0;
    return {
      ...b,
      reviewCount,
      avgRating,
    };
  });

  return NextResponse.json({ branches: formatted });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = createBranchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const branch = await prisma.branch.create({
      data: parsed.data,
      include: { washBays: true },
    });
    return NextResponse.json({ branch }, { status: 201 });
  } catch (err) {
    console.error("Branch POST error:", err);
    return NextResponse.json({ error: "Failed to create branch (slug may exist)" }, { status: 400 });
  }
}
