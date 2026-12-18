import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, teachers, users } from "@/db/schema";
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

    const [existing] = await db.select().from(teachers).where(eq(teachers.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(teachers)
        .set({
          fullName: body.fullName ?? existing.fullName,
          phone: body.phone ?? existing.phone,
          designation: body.designation ?? existing.designation,
          qualification: body.qualification ?? existing.qualification,
          experienceYears: body.experienceYears ?? existing.experienceYears,
          subjectsText: body.subjectsText ?? existing.subjectsText,
          bio: body.bio ?? existing.bio,
          photoUrl: body.photoUrl ?? existing.photoUrl,
          isPublic: body.isPublic ?? existing.isPublic,
          status: body.status ?? existing.status,
          updatedAt: new Date(),
        })
        .where(eq(teachers.id, id))
        .returning();

      if (body.fullName) {
        await tx
          .update(profiles)
          .set({ fullName: body.fullName })
          .where(eq(profiles.userId, existing.userId));
      }
      if (body.status) {
        await tx
          .update(users)
          .set({ status: body.status })
          .where(eq(users.id, existing.userId));
      }
      return row;
    });

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TEACHER_UPDATED",
      entityType: "teacher",
      entityId: id,
    });

    return NextResponse.json({ teacher: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update teacher" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const [existing] = await db.select().from(teachers).where(eq(teachers.id, id)).limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    await db.delete(users).where(eq(users.id, existing.userId));

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TEACHER_DELETED",
      entityType: "teacher",
      entityId: id,
      details: { fullName: existing.fullName },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete teacher" }, { status: 500 });
  }
}
