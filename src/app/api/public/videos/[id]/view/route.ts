import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import { videos } from "@/db/schema";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    await db
      .update(videos)
      .set({ viewsCount: sql`${videos.viewsCount} + 1` })
      .where(
        and(
          eq(videos.id, id),
          eq(videos.isPublished, true),
          eq(videos.approvalStatus, "approved")
        )
      );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
