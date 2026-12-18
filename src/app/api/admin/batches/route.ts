import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, batches, classes, students, teachers } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { createBatchSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

function timesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && bStart < aEnd;
}

export async function GET() {
  try {
    await requireAuth(["admin", "teacher"]);
    const [allBatches, allClasses, allTeachers, allStudents] = await Promise.all([
      db.select().from(batches).orderBy(desc(batches.createdAt)),
      db.select().from(classes),
      db.select().from(teachers),
      db.select({ id: students.id, batchId: students.batchId, fullName: students.fullName }).from(students),
    ]);

    const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const teacherMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));

    const enriched = allBatches.map((b) => {
      const enrolled = allStudents.filter((s) => s.batchId === b.id);
      return {
        ...b,
        className: classMap.get(b.classId) || "Unknown",
        teacherName: b.primaryTeacherId ? teacherMap.get(b.primaryTeacherId) || "Unassigned" : "Unassigned",
        enrolledCount: enrolled.length,
      };
    });

    return NextResponse.json({ batches: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load batches" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const parsed = createBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid batch details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.startTime >= d.endTime) {
      return NextResponse.json(
        { error: "Batch end time must be after start time." },
        { status: 400 }
      );
    }

    // Conflict detection: prevent conflicting teacher schedules & room bookings
    const activeBatches = await db
      .select()
      .from(batches)
      .where(eq(batches.status, "active"));

    for (const existing of activeBatches) {
      const sharedDay = (existing.daysOfWeek || []).some((day) =>
        d.daysOfWeek.includes(day)
      );
      if (!sharedDay) continue;
      if (!timesOverlap(d.startTime, d.endTime, existing.startTime, existing.endTime)) {
        continue;
      }
      if (existing.roomNumber.toLowerCase() === d.roomNumber.toLowerCase()) {
        return NextResponse.json(
          {
            error: `Room conflict: ${d.roomNumber} is already booked by "${existing.name}" (${existing.startTime}–${existing.endTime}).`,
          },
          { status: 409 }
        );
      }
      if (d.primaryTeacherId && existing.primaryTeacherId === d.primaryTeacherId) {
        return NextResponse.json(
          {
            error: `Teacher conflict: assigned teacher is already scheduled in "${existing.name}" (${existing.startTime}–${existing.endTime}).`,
          },
          { status: 409 }
        );
      }
    }

    const [currentAy] = await db
      .select()
      .from(academicYears)
      .where(eq(academicYears.isCurrent, true))
      .limit(1);

    const [created] = await db
      .insert(batches)
      .values({
        batchCode: d.batchCode.toUpperCase(),
        name: d.name,
        classId: d.classId,
        academicYearId: currentAy?.id || null,
        primaryTeacherId: d.primaryTeacherId || null,
        subjectsText: d.subjectsText || null,
        startDate: d.startDate,
        endDate: d.endDate || null,
        startTime: d.startTime,
        endTime: d.endTime,
        daysOfWeek: d.daysOfWeek,
        maxCapacity: d.maxCapacity,
        roomNumber: d.roomNumber,
        status: d.status,
      })
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "BATCH_CREATED",
      entityType: "batch",
      entityId: created.id,
      details: { name: created.name, batchCode: created.batchCode },
    });

    return NextResponse.json({ batch: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create batch" }, { status: 500 });
  }
}
