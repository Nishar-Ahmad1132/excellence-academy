import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { notifyUsersByRole, recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();

    const [existing] = await db.select().from(videos).where(eq(videos.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const approvalStatus = body.approvalStatus ?? existing.approvalStatus;
    const isPublished =
      approvalStatus === "approved"
        ? body.isPublished ?? existing.isPublished
        : false;

    const [updated] = await db
      .update(videos)
      .set({
        title: body.title ?? existing.title,
        description: body.description ?? existing.description,
        visibility: body.visibility ?? existing.visibility,
        approvalStatus,
        isPublished,
        approvedBy: approvalStatus === "approved" ? session.userId : existing.approvedBy,
        updatedAt: new Date(),
      })
      .where(eq(videos.id, id))
      .returning();

    if (approvalStatus === "approved" && existing.approvalStatus !== "approved") {
      await notifyUsersByRole("student", {
        title: "New Study Video Available",
        message: `"${updated.title}" has been approved and published.`,
        type: "video",
        linkUrl: "/student/learning",
      });
    }

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "VIDEO_MODERATED",
      entityType: "video",
      entityId: id,
      details: { approvalStatus, isPublished },
    });

    return NextResponse.json({ video: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(videos).where(eq(videos.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "VIDEO_DELETED",
      entityType: "video",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete video" }, { status: 500 });
  }
}
