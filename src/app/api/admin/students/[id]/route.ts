import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  attendance,
  batches,
  classes,
  examResults,
  examinations,
  feePayments,
  profiles,
  studentEnrollments,
  studentFeeAccounts,
  students,
  users,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(["admin", "teacher"]);
    const { id } = await context.params;

    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.id, id))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const [cls, batch, attRows, feeAccounts, payments, results, exams] = await Promise.all([
      student.classId
        ? db.select().from(classes).where(eq(classes.id, student.classId)).limit(1)
        : Promise.resolve([]),
      student.batchId
        ? db.select().from(batches).where(eq(batches.id, student.batchId)).limit(1)
        : Promise.resolve([]),
      db
        .select()
        .from(attendance)
        .where(eq(attendance.studentId, student.id))
        .orderBy(desc(attendance.attendanceDate))
        .limit(30),
      db
        .select()
        .from(studentFeeAccounts)
        .where(eq(studentFeeAccounts.studentId, student.id)),
      db
        .select()
        .from(feePayments)
        .where(eq(feePayments.studentId, student.id))
        .orderBy(desc(feePayments.paymentDate)),
      db.select().from(examResults).where(eq(examResults.studentId, student.id)),
      db.select().from(examinations),
    ]);

    const examMap = new Map(exams.map((e) => [e.id, e]));

    return NextResponse.json({
      student: {
        ...student,
        className: cls[0]?.name || "Unassigned",
        batchName: batch[0]?.name || "Unassigned",
      },
      attendanceHistory: attRows,
      feeAccount: feeAccounts[0] || null,
      payments,
      results: results.map((r) => ({
        ...r,
        examTitle: examMap.get(r.examinationId)?.title || "Assessment",
        examDate: examMap.get(r.examinationId)?.examDate || null,
      })),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load student profile" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();

    const [existing] = await db
      .select()
      .from(students)
      .where(eq(students.id, id))
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(students)
        .set({
          fullName: body.fullName ?? existing.fullName,
          phone: body.phone ?? existing.phone,
          address: body.address ?? existing.address,
          classId: body.classId ?? existing.classId,
          batchId: body.batchId === "" ? null : body.batchId ?? existing.batchId,
          rollNumber: body.rollNumber ?? existing.rollNumber,
          parentName: body.parentName ?? existing.parentName,
          parentPhone: body.parentPhone ?? existing.parentPhone,
          emergencyContact: body.emergencyContact ?? existing.emergencyContact,
          photoUrl: body.photoUrl ?? existing.photoUrl,
          status: body.status ?? existing.status,
          updatedAt: new Date(),
        })
        .where(eq(students.id, id))
        .returning();

      if (body.fullName) {
        await tx
          .update(profiles)
          .set({ fullName: body.fullName, updatedAt: new Date() })
          .where(eq(profiles.userId, existing.userId));
      }

      if (body.status) {
        await tx
          .update(users)
          .set({
            status: body.status === "active" ? "active" : "inactive",
            updatedAt: new Date(),
          })
          .where(eq(users.id, existing.userId));
      }

      if (
        (body.classId && body.classId !== existing.classId) ||
        (body.batchId && body.batchId !== existing.batchId)
      ) {
        if (existing.academicYearId) {
          await tx.insert(studentEnrollments).values({
            studentId: existing.id,
            classId: body.classId || existing.classId!,
            batchId: body.batchId || existing.batchId,
            academicYearId: existing.academicYearId,
            rollNumber: body.rollNumber ?? existing.rollNumber,
            status: body.action === "promote" ? "promoted" : "transferred",
          });
        }
      }

      return row;
    });

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: body.action === "promote" ? "STUDENT_PROMOTED" : "STUDENT_UPDATED",
      entityType: "student",
      entityId: id,
      details: { updatedFields: Object.keys(body) },
    });

    return NextResponse.json({ student: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update student" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const [existing] = await db
      .select()
      .from(students)
      .where(eq(students.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await db.delete(users).where(eq(users.id, existing.userId));

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "STUDENT_DELETED",
      entityType: "student",
      entityId: id,
      details: { fullName: existing.fullName, studentCode: existing.studentCode },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete student" }, { status: 500 });
  }
}
