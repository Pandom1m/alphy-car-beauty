import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createPostSchema = z.object({
  category: z
    .enum(["BEFORE_AFTER", "SHOWCASE", "DETAILING_TIPS", "SELF_WASH", "QA"])
    .default("SHOWCASE"),
  title: z.string().min(3).max(160),
  content: z.string().min(3).max(4000),
  vehicleId: z.string().optional().nullable(),
  branchId: z.string().optional().nullable(),
  mediaType: z
    .enum(["NONE", "IMAGE", "BEFORE_AFTER", "STUDIO_TEMPLATE", "VIDEO"])
    .default("NONE"),
  mediaUrl: z.string().optional().nullable(),
  beforeImageUrl: z.string().optional().nullable(),
  afterImageUrl: z.string().optional().nullable(),
  templateConfig: z.record(z.unknown()).optional().nullable(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const q = searchParams.get("q")?.trim();
  const user = await getCurrentUser();

  const posts = await prisma.post.findMany({
    where: {
      ...(category && category !== "ALL" ? { category } : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { content: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
    include: {
      user: { select: { id: true, name: true, role: true } },
      vehicle: { select: { id: true, brand: true, model: true, year: true, color: true } },
      branch: { select: { id: true, nameTr: true, nameEn: true, nameDe: true, slug: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true, role: true } },
        },
      },
      likes: { select: { userId: true } },
    },
  });

  const formatted = posts.map((p) => ({
    ...p,
    templateConfig: p.templateConfigJson ? safeParseJson(p.templateConfigJson) : null,
    likeCount: p.likes.length,
    likedByMe: user ? p.likes.some((l) => l.userId === user.id) : false,
  }));

  return NextResponse.json({ posts: formatted });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const post = await prisma.post.create({
      data: {
        userId: user.id,
        category: d.category,
        title: d.title.trim(),
        content: d.content.trim(),
        vehicleId: d.vehicleId || null,
        branchId: d.branchId || null,
        mediaType: d.mediaType,
        mediaUrl: d.mediaUrl || null,
        beforeImageUrl: d.beforeImageUrl || null,
        afterImageUrl: d.afterImageUrl || null,
        templateConfigJson: d.templateConfig ? JSON.stringify(d.templateConfig) : null,
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
        vehicle: { select: { id: true, brand: true, model: true, year: true, color: true } },
        branch: { select: { id: true, nameTr: true, nameEn: true, nameDe: true, slug: true } },
        comments: true,
        likes: true,
      },
    });

    return NextResponse.json(
      {
        post: {
          ...post,
          templateConfig: d.templateConfig ?? null,
          likeCount: 0,
          likedByMe: false,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Post POST error:", err);
    return NextResponse.json({ error: "Failed to publish post" }, { status: 500 });
  }
}

function safeParseJson(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
