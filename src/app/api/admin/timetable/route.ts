import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { batches, classes, subjects, teachers, timetable } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(["admin", "teacher"]);
    const batchId = request.nextUrl.searchParams.get("batchId") || "";
    const teacherId = request.nextUrl.searchParams.get("teacherId") || "";

    const [rows, allClasses, allBatches, allSubjects, allTeachers] = await Promise.all([
      db.select().from(timetable),
      db.select().from(classes),
      db.select().from(batches),
      db.select().from(subjects),
      db.select().from(teachers),
    ]);

    const cMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const bMap = new Map(allBatches.map((b) => [b.id, b.name]));
    const sMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    const tMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));

    const filtered = rows
      .filter((r) => {
        if (batchId && r.batchId !== batchId) return false;
        if (teacherId && r.teacherId !== teacherId) return false;
        return true;
      })
      .map((r) => ({
        ...r,
        className: cMap.get(r.classId) || "",
        batchName: bMap.get(r.batchId) || "",
        subjectName: sMap.get(r.subjectId) || "",
        teacherName: tMap.get(r.teacherId) || "",
      }));

    return NextResponse.json({ timetable: filtered });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load timetable" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();

    const { classId, batchId, subjectId, teacherId, dayOfWeek, startTime, endTime, roomNumber, notes } =
      body;

    if (!classId || !batchId || !subjectId || !teacherId || !dayOfWeek || !startTime || !endTime || !roomNumber) {
      return NextResponse.json({ error: "All schedule fields are required" }, { status: 400 });
    }

    if (startTime >= endTime) {
      return NextResponse.json({ error: "End time must be after start time" }, { status: 400 });
    }

    const existingSameDay = await db
      .select()
      .from(timetable)
      .where(eq(timetable.dayOfWeek, dayOfWeek));

    for (const slot of existingSameDay) {
      if (slot.status === "cancelled") continue;
      if (!(startTime < slot.endTime && slot.startTime < endTime)) continue;
      if (slot.teacherId === teacherId) {
        return NextResponse.json(
          { error: `Teacher already has a class on ${dayOfWeek} (${slot.startTime}–${slot.endTime}).` },
          { status: 409 }
        );
      }
      if (slot.roomNumber.toLowerCase() === String(roomNumber).toLowerCase()) {
        return NextResponse.json(
          { error: `Room ${roomNumber} is already occupied on ${dayOfWeek} (${slot.startTime}–${slot.endTime}).` },
          { status: 409 }
        );
      }
    }

    const [created] = await db
      .insert(timetable)
      .values({
        classId,
        batchId,
        subjectId,
        teacherId,
        dayOfWeek,
        startTime,
        endTime,
        roomNumber,
        notes: notes || null,
        status: "scheduled",
      })
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TIMETABLE_SLOT_CREATED",
      entityType: "timetable",
      entityId: created.id,
    });

    return NextResponse.json({ slot: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create schedule slot" }, { status: 500 });
  }
}
