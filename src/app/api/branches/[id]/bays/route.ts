import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createBaySchema = z.object({
  code: z.string().min(2).max(20),
  nameTr: z.string().min(2).max(100),
  nameEn: z.string().min(2).max(100),
  nameDe: z.string().min(2).max(100),
  priceTwoHours: z.coerce.number().min(50),
  hasFoamCannon: z.boolean().default(true),
  hasVacuum: z.boolean().default(true),
  hasHotWater: z.boolean().default(true),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id: branchId } = await context.params;
  const body = await req.json();
  const parsed = createBaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }

  try {
    const bay = await prisma.washBay.create({
      data: {
        branchId,
        ...parsed.data,
        code: parsed.data.code.toUpperCase(),
      },
    });
    return NextResponse.json({ bay }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Bay code already exists in this branch" }, { status: 409 });
  }
}
