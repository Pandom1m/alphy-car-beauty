import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const updatePostSchema = z.object({
  title: z.string().min(3).max(160).optional(),
  content: z.string().min(3).max(4000).optional(),
  category: z
    .enum(["BEFORE_AFTER", "SHOWCASE", "DETAILING_TIPS", "SELF_WASH", "QA"])
    .optional(),
  isPinned: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, role: true } },
      vehicle: { select: { id: true, brand: true, model: true, year: true, color: true } },
      branch: { select: { id: true, nameTr: true, nameEn: true, nameDe: true, slug: true } },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { user: { select: { id: true, name: true, role: true } } },
      },
      likes: { select: { userId: true } },
    },
  });

  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  return NextResponse.json({
    post: {
      ...post,
      templateConfig: post.templateConfigJson ? JSON.parse(post.templateConfigJson) : null,
      likeCount: post.likes.length,
      likedByMe: user ? post.likes.some((l) => l.userId === user.id) : false,
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Post not found" }, { status: 404 });

  const isAdmin = user.role === "ADMIN";
  if (existing.userId !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updatePostSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validation failed" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) data.title = parsed.data.title.trim();
  if (parsed.data.content !== undefined) data.content = parsed.data.content.trim();
  if (parsed.data.category !== undefined) data.category = parsed.data.category;
  if (parsed.data.isPinned !== undefined && isAdmin) data.isPinned = parsed.data.isPinned;

  const updated = await prisma.post.update({ where: { id }, data });
  return NextResponse.json({ post: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const existing = await prisma.post.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  if (existing.userId !== user.id && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.post.delete({ where: { id } });
  return NextResponse.json({ deleted: true });
}
