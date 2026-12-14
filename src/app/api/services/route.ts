import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const serviceSchema = z.object({
  slug: z.string().min(2).max(80),
  category: z.enum(["PACKAGE", "POLISH", "CERAMIC", "INTERIOR", "PPF"]).default("PACKAGE"),
  nameTr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  nameDe: z.string().min(2).max(120),
  descTr: z.string().min(2).max(600),
  descEn: z.string().min(2).max(600),
  descDe: z.string().min(2).max(600),
  featuresTr: z.array(z.string()).default([]),
  featuresEn: z.array(z.string()).default([]),
  featuresDe: z.array(z.string()).default([]),
  basePrice: z.coerce.number().min(100),
  durationMinutes: z.coerce.number().int().min(30).max(720).default(180),
  isPopular: z.boolean().default(false),
  imageUrl: z
    .string()
    .default(
      "https://images.unsplash.com/photo-1507136566006-cfc505b114fc?auto=format&fit=crop&q=80&w=900"
    ),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const all = searchParams.get("all") === "true";

  const services = await prisma.service.findMany({
    where: all ? {} : { isActive: true },
    orderBy: [{ isPopular: "desc" }, { basePrice: "asc" }],
  });

  const formatted = services.map((s) => ({
    ...s,
    featuresTr: safeJsonArray(s.featuresTrJson),
    featuresEn: safeJsonArray(s.featuresEnJson),
    featuresDe: safeJsonArray(s.featuresDeJson),
  }));

  return NextResponse.json({ services: formatted });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = serviceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const service = await prisma.service.create({
    data: {
      slug: d.slug,
      category: d.category,
      nameTr: d.nameTr,
      nameEn: d.nameEn,
      nameDe: d.nameDe,
      descTr: d.descTr,
      descEn: d.descEn,
      descDe: d.descDe,
      featuresTrJson: JSON.stringify(d.featuresTr),
      featuresEnJson: JSON.stringify(d.featuresEn),
      featuresDeJson: JSON.stringify(d.featuresDe),
      basePrice: d.basePrice,
      durationMinutes: d.durationMinutes,
      isPopular: d.isPopular,
      imageUrl: d.imageUrl,
    },
  });

  return NextResponse.json({ service }, { status: 201 });
}

function safeJsonArray(raw: string): string[] {
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}
