import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/webm": ".webm",
  "video/mp4": ".mp4",
};

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB locally (supports Studio WebM videos & high-res car photos)
const MAX_VERCEL_BYTES = 4 * 1024 * 1024; // 4 MB limit for serverless Data URL uploads on Vercel

export async function saveUploadedFile(
  file: File,
  folder: "vehicles" | "forum" | "studio" = "forum"
): Promise<{ url: string; mime: string; size: number }> {
  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    throw new Error(`Unsupported file type: ${file.type}. Allowed: JPG, PNG, WEBP, GIF, WEBM, MP4.`);
  }

  const isVercel = process.env.VERCEL === "1";
  const limit = isVercel ? MAX_VERCEL_BYTES : MAX_BYTES;
  if (file.size > limit) {
    throw new Error(
      isVercel
        ? "File exceeds maximum allowed size of 4 MB in cloud demo mode."
        : "File exceeds maximum allowed size of 25 MB."
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Vercel serverless filesystem is read-only; return a portable Data URL for uploaded media
  if (isVercel) {
    return {
      url: `data:${file.type};base64,${buffer.toString("base64")}`,
      mime: file.type,
      size: file.size,
    };
  }

  const fileName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const targetDir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, fileName), buffer);

  return {
    url: `/uploads/${folder}/${fileName}`,
    mime: file.type,
    size: file.size,
  };
}
