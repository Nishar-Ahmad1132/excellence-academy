import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ bucket: string; filename: string }> }
) {
  try {
    await requireAuth(["admin", "teacher", "student"]);
    const { bucket, filename } = await context.params;
    const safeBucket = bucket.replace(/[^a-z0-9-_]/gi, "");
    const safeFile = path.basename(filename);

    const diskPath = path.join(
      process.cwd(),
      ".data",
      "private-uploads",
      safeBucket,
      safeFile
    );

    if (!fs.existsSync(diskPath)) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const buffer = fs.readFileSync(diskPath);
    const ext = path.extname(safeFile).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
        ? "image/png"
        : ext === ".jpg" || ext === ".jpeg"
        ? "image/jpeg"
        : "application/octet-stream";

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${safeFile}"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to serve file" }, { status: 500 });
  }
}
