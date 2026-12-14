import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const createCommentSchema = z.object({
  content: z.string().min(1).max(1200),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: postId } = await context.params;
  const body = await req.json();
  const parsed = createCommentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });

  const comment = await prisma.comment.create({
    data: {
      postId,
      userId: user.id,
      content: parsed.data.content.trim(),
    },
    include: {
      user: { select: { id: true, name: true, role: true } },
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}
