import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().toLowerCase(),
  phone: z.string().max(30).optional().or(z.literal("")),
  password: z.string().min(6).max(100),
  preferredLocale: z.enum(["tr", "en", "de"]).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email: parsed.data.email } });
    if (existing) {
      return NextResponse.json({ error: "Email is already registered" }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim(),
        phone: parsed.data.phone?.trim() || null,
        passwordHash,
        preferredLocale: parsed.data.preferredLocale ?? "tr",
        loyaltyPoints: 100, // Welcome bonus!
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        preferredLocale: true,
        loyaltyPoints: true,
      },
    });

    await setSessionCookie({
      userId: user.id,
      email: user.email,
      role: user.role === "ADMIN" ? "ADMIN" : "USER",
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
