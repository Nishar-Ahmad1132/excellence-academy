import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { attendance, attendanceSessions, batches, students } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { markAttendanceSchema } from "@/lib/validators";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const batchId = request.nextUrl.searchParams.get("batchId") || "";
    const date = request.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);

    // If teacher, ensure they can only query batches assigned to them (or all if admin)
    const allBatches = await db.select().from(batches);
    const allowedBatches =
      session.role === "admin"
        ? allBatches
        : allBatches.filter((b) => b.primaryTeacherId === session.teacherId);

    const activeBatchId = batchId || allowedBatches[0]?.id || "";
    if (!activeBatchId) {
      return NextResponse.json({
        batches: allowedBatches,
        students: [],
        records: [],
        lowAttendance: [],
      });
    }

    if (
      session.role === "teacher" &&
      !allowedBatches.some((b) => b.id === activeBatchId)
    ) {
      return NextResponse.json(
        { error: "You are not assigned to this batch" },
        { status: 403 }
      );
    }

    const [batchStudents, dayRecords, allBatchRecords] = await Promise.all([
      db.select().from(students).where(eq(students.batchId, activeBatchId)),
      db
        .select()
        .from(attendance)
        .where(
          and(
            eq(attendance.batchId, activeBatchId),
            eq(attendance.attendanceDate, date)
          )
        ),
      db
        .select()
        .from(attendance)
        .where(eq(attendance.batchId, activeBatchId))
        .orderBy(desc(attendance.attendanceDate)),
    ]);

    // Calculate student attendance percentage & identify low attendance (<75%)
    const statsByStudent = batchStudents.map((st) => {
      const recs = allBatchRecords.filter((r) => r.studentId === st.id);
      const presentCount = recs.filter(
        (r) => r.status === "present" || r.status === "late"
      ).length;
      const pct = recs.length > 0 ? Math.round((presentCount / recs.length) * 100) : 100;
      const todayRec = dayRecords.find((r) => r.studentId === st.id);
      return {
        studentId: st.id,
        studentCode: st.studentCode,
        fullName: st.fullName,
        rollNumber: st.rollNumber,
        todayStatus: todayRec?.status || "present",
        todayRemarks: todayRec?.remarks || "",
        alreadyMarked: Boolean(todayRec),
        totalSessions: recs.length,
        presentSessions: presentCount,
        attendancePercentage: pct,
      };
    });

    const lowAttendance = statsByStudent.filter(
      (s) => s.totalSessions > 0 && s.attendancePercentage < 75
    );

    return NextResponse.json({
      batches: allowedBatches,
      activeBatchId,
      date,
      students: statsByStudent,
      lowAttendance,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load attendance" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const body = await request.json();
    const parsed = markAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid attendance payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [batch] = await db.select().from(batches).where(eq(batches.id, d.batchId)).limit(1);
    if (!batch) {
      return NextResponse.json({ error: "Batch not found" }, { status: 404 });
    }

    if (session.role === "teacher" && batch.primaryTeacherId !== session.teacherId) {
      return NextResponse.json(
        { error: "Teachers can only mark attendance for their assigned batches." },
        { status: 403 }
      );
    }

    await db.transaction(async (tx) => {
      // Upsert attendance session to prevent duplicates
      const [existingSession] = await tx
        .select()
        .from(attendanceSessions)
        .where(
          and(
            eq(attendanceSessions.batchId, d.batchId),
            eq(attendanceSessions.sessionDate, d.attendanceDate)
          )
        )
        .limit(1);

      let sessionId = existingSession?.id;
      if (!sessionId) {
        const [newSess] = await tx
          .insert(attendanceSessions)
          .values({
            classId: batch.classId,
            batchId: d.batchId,
            sessionDate: d.attendanceDate,
            takenBy: session.userId,
            topic: d.topic || null,
          })
          .returning();
        sessionId = newSess.id;
      } else {
        await tx
          .update(attendanceSessions)
          .set({ topic: d.topic ?? existingSession.topic, updatedAt: new Date() })
          .where(eq(attendanceSessions.id, sessionId));
      }

      for (const rec of d.records) {
        const [existingRec] = await tx
          .select()
          .from(attendance)
          .where(
            and(
              eq(attendance.studentId, rec.studentId),
              eq(attendance.batchId, d.batchId),
              eq(attendance.attendanceDate, d.attendanceDate)
            )
          )
          .limit(1);

        if (existingRec) {
          await tx
            .update(attendance)
            .set({
              status: rec.status,
              remarks: rec.remarks || null,
              markedBy: session.userId,
              updatedAt: new Date(),
            })
            .where(eq(attendance.id, existingRec.id));
        } else {
          await tx.insert(attendance).values({
            sessionId,
            studentId: rec.studentId,
            batchId: d.batchId,
            attendanceDate: d.attendanceDate,
            status: rec.status,
            remarks: rec.remarks || null,
            markedBy: session.userId,
          });
        }
      }
    });

    // Notify absent students
    const absentIds = d.records.filter((r) => r.status === "absent").map((r) => r.studentId);
    if (absentIds.length > 0) {
      const absentStudents = await db.select().from(students);
      for (const st of absentStudents.filter((s) => absentIds.includes(s.id))) {
        await createNotification({
          userId: st.userId,
          title: "Attendance Marked Absent",
          message: `You were marked absent on ${d.attendanceDate} for ${batch.name}.`,
          type: "attendance",
          linkUrl: "/student/attendance",
        });
      }
    }

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "ATTENDANCE_MARKED",
      entityType: "attendance_session",
      entityId: d.batchId,
      details: { date: d.attendanceDate, count: d.records.length },
    });

    return NextResponse.json({ ok: true, count: d.records.length });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to save attendance" }, { status: 500 });
  }
}
