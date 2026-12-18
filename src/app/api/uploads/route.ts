import { NextRequest, NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth";
import { saveUploadedFile, type UploadBucket } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher", "student"]);
    const formData = await request.formData();
    const file = formData.get("file");
    const bucket = (formData.get("bucket") as UploadBucket) || "images";
    const isPrivate = formData.get("private") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (session.role === "student" && bucket === "videos") {
      return NextResponse.json({ error: "Students cannot upload videos" }, { status: 403 });
    }

    const result = await saveUploadedFile(file, bucket, isPrivate);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const msg = error instanceof Error ? error.message : "Upload failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
