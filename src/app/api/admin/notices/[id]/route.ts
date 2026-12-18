import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notices } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();

    const [existing] = await db.select().from(notices).where(eq(notices.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Notice not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(notices)
      .set({
        title: body.title ?? existing.title,
        description: body.description ?? existing.description,
        category: body.category ?? existing.category,
        priority: body.priority ?? existing.priority,
        status: body.status ?? existing.status,
        isPublic: body.isPublic ?? existing.isPublic,
        showInTicker: body.showInTicker ?? existing.showInTicker,
        expiryAt:
          body.expiryAt === ""
            ? null
            : body.expiryAt
            ? new Date(body.expiryAt)
            : existing.expiryAt,
        updatedAt: new Date(),
      })
      .where(eq(notices.id, id))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "NOTICE_UPDATED",
      entityType: "notice",
      entityId: id,
    });

    return NextResponse.json({ notice: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update notice" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(notices).where(eq(notices.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "NOTICE_DELETED",
      entityType: "notice",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete notice" }, { status: 500 });
  }
}
