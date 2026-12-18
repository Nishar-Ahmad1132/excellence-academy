import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { batches } from "@/db/schema";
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

    const [existing] = await db.select().from(batches).where(eq(batches.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(batches)
      .set({
        name: body.name ?? existing.name,
        primaryTeacherId:
          body.primaryTeacherId === ""
            ? null
            : body.primaryTeacherId ?? existing.primaryTeacherId,
        subjectsText: body.subjectsText ?? existing.subjectsText,
        startTime: body.startTime ?? existing.startTime,
        endTime: body.endTime ?? existing.endTime,
        daysOfWeek: body.daysOfWeek ?? existing.daysOfWeek,
        maxCapacity: body.maxCapacity ?? existing.maxCapacity,
        roomNumber: body.roomNumber ?? existing.roomNumber,
        status: body.status ?? existing.status,
        updatedAt: new Date(),
      })
      .where(eq(batches.id, id))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "BATCH_UPDATED",
      entityType: "batch",
      entityId: id,
    });

    return NextResponse.json({ batch: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update batch" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(batches).where(eq(batches.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "BATCH_DELETED",
      entityType: "batch",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete batch" }, { status: 500 });
  }
}
