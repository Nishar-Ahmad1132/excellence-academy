import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export type UploadBucket = "images" | "videos" | "documents" | "avatars";

const MAX_SIZES: Record<UploadBucket, number> = {
  images: 5 * 1024 * 1024, // 5MB
  avatars: 3 * 1024 * 1024, // 3MB
  documents: 15 * 1024 * 1024, // 15MB
  videos: 150 * 1024 * 1024, // 150MB
};

const ALLOWED_MIME: Record<UploadBucket, string[]> = {
  images: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"],
  avatars: ["image/jpeg", "image/png", "image/webp"],
  documents: [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  videos: ["video/mp4", "video/webm", "video/ogg"],
};

export interface StoredFileResult {
  url: string;
  storagePath: string;
  provider: "supabase" | "local";
  mimeType: string;
  size: number;
}

export async function saveUploadedFile(
  file: File,
  bucket: UploadBucket,
  isPrivate = false
): Promise<StoredFileResult> {
  if (!file || file.size === 0) {
    throw new Error("Empty file provided.");
  }

  const maxSize = MAX_SIZES[bucket];
  if (file.size > maxSize) {
    throw new Error(
      `File exceeds maximum allowed size (${Math.round(maxSize / (1024 * 1024))} MB).`
    );
  }

  const allowed = ALLOWED_MIME[bucket];
  if (!allowed.includes(file.type)) {
    throw new Error(`Unsupported file type "${file.type}" for ${bucket}.`);
  }

  const ext = path.extname(file.name).replace(/[^a-zA-Z0-9.]/g, "") || ".bin";
  const safeBase = path
    .basename(file.name, ext)
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .slice(0, 40);
  const fileName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}${ext}`;
  const storagePath = `${bucket}/${fileName}`;

  const bytes = Buffer.from(await file.arrayBuffer());

  // Use Supabase Storage if credentials are configured
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseServiceKey) {
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const bucketName = isPrivate ? "excellence-private" : "excellence-public";
    const { error } = await supabase.storage.from(bucketName).upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }

    if (isPrivate) {
      const { data: signed } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(storagePath, 60 * 60 * 24);
      return {
        url: signed?.signedUrl || storagePath,
        storagePath,
        provider: "supabase",
        mimeType: file.type,
        size: file.size,
      };
    }

    const { data: publicUrl } = supabase.storage.from(bucketName).getPublicUrl(storagePath);
    return {
      url: publicUrl.publicUrl,
      storagePath,
      provider: "supabase",
      mimeType: file.type,
      size: file.size,
    };
  }

  // Fallback to local filesystem storage
  const rootDir = isPrivate
    ? path.join(process.cwd(), ".data", "private-uploads", bucket)
    : path.join(process.cwd(), "public", "uploads", bucket);
  fs.mkdirSync(rootDir, { recursive: true });
  const diskPath = path.join(rootDir, fileName);
  fs.writeFileSync(diskPath, bytes);

  return {
    url: isPrivate ? `/api/files/private/${bucket}/${fileName}` : `/uploads/${bucket}/${fileName}`,
    storagePath,
    provider: "local",
    mimeType: file.type,
    size: file.size,
  };
}
