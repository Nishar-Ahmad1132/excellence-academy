import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { timetable } from "@/db/schema";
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

    const [updated] = await db
      .update(timetable)
      .set({
        status: body.status,
        startTime: body.startTime,
        endTime: body.endTime,
        roomNumber: body.roomNumber,
        notes: body.notes,
        updatedAt: new Date(),
      })
      .where(eq(timetable.id, id))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TIMETABLE_SLOT_UPDATED",
      entityType: "timetable",
      entityId: id,
    });

    return NextResponse.json({ slot: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update slot" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(timetable).where(eq(timetable.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TIMETABLE_SLOT_DELETED",
      entityType: "timetable",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete slot" }, { status: 500 });
  }
}
