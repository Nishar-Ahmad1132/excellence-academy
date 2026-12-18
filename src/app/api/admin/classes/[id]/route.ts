import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { classes } from "@/db/schema";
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

    const [existing] = await db.select().from(classes).where(eq(classes.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(classes)
      .set({
        name: body.name ?? existing.name,
        level: body.level ?? existing.level,
        displayOrder: body.displayOrder ?? existing.displayOrder,
        description: body.description ?? existing.description,
        capacity: body.capacity ?? existing.capacity,
        subjectsSummary: body.subjectsSummary ?? existing.subjectsSummary,
        tuitionFeeMonthly:
          body.tuitionFeeMonthly !== undefined
            ? Number(body.tuitionFeeMonthly).toFixed(2)
            : existing.tuitionFeeMonthly,
        tuitionFeeAnnual:
          body.tuitionFeeAnnual !== undefined
            ? Number(body.tuitionFeeAnnual).toFixed(2)
            : existing.tuitionFeeAnnual,
        isActive: body.isActive ?? existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(classes.id, id))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CLASS_UPDATED",
      entityType: "class",
      entityId: id,
    });

    return NextResponse.json({ class: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update class" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(classes).where(eq(classes.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CLASS_DELETED",
      entityType: "class",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete class" }, { status: 500 });
  }
}
