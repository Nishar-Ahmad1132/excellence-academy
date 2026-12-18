import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  attendance,
  batches,
  classes,
  examResults,
  examinations,
  notices,
  students,
  subjects,
  teacherAssignments,
  teachers,
  timetable,
  videos,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAuth(["teacher", "admin"]);

    const [teacher] = session.teacherId
      ? await db.select().from(teachers).where(eq(teachers.id, session.teacherId)).limit(1)
      : await db.select().from(teachers).limit(1);

    if (!teacher) {
      return NextResponse.json({ error: "Teacher profile not found" }, { status: 404 });
    }

    const [allBatches, extraAssignments, allClasses, allSubjects] = await Promise.all([
      db.select().from(batches),
      db.select().from(teacherAssignments).where(eq(teacherAssignments.teacherId, teacher.id)),
      db.select().from(classes),
      db.select().from(subjects),
    ]);

    const assignedBatchIds = Array.from(
      new Set([
        ...allBatches.filter((b) => b.primaryTeacherId === teacher.id).map((b) => b.id),
        ...extraAssignments.map((a) => a.batchId).filter((id): id is string => Boolean(id)),
      ])
    );

    const assignedBatches = allBatches.filter((b) => assignedBatchIds.includes(b.id));
    const cMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const sMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    const bMap = new Map(allBatches.map((b) => [b.id, b.name]));

    const batchStudents =
      assignedBatchIds.length > 0
        ? await db.select().from(students).where(inArray(students.batchId, assignedBatchIds))
        : [];

    const [teacherTimetable, teacherAttendance, teacherVideos, teacherAssignmentsRows, teacherExams, allResults, recentNotices] =
      await Promise.all([
        db.select().from(timetable).where(eq(timetable.teacherId, teacher.id)),
        assignedBatchIds.length > 0
          ? db.select().from(attendance).where(inArray(attendance.batchId, assignedBatchIds))
          : Promise.resolve([]),
        db.select().from(videos).where(eq(videos.teacherId, teacher.id)).orderBy(desc(videos.createdAt)),
        db.select().from(assignments).where(eq(assignments.teacherId, teacher.id)).orderBy(desc(assignments.createdAt)),
        assignedBatchIds.length > 0
          ? db.select().from(examinations).where(inArray(examinations.batchId, assignedBatchIds)).orderBy(desc(examinations.examDate))
          : Promise.resolve([]),
        db.select().from(examResults),
        db.select().from(notices).orderBy(desc(notices.publishAt)).limit(6),
      ]);

    const presentCount = teacherAttendance.filter(
      (a) => a.status === "present" || a.status === "late"
    ).length;
    const avgAttendancePct =
      teacherAttendance.length > 0
        ? Math.round((presentCount / teacherAttendance.length) * 100)
        : 100;

    return NextResponse.json({
      teacher,
      stats: {
        assignedBatchesCount: assignedBatches.length,
        totalStudents: batchStudents.length,
        avgAttendancePct,
        upcomingClassesCount: teacherTimetable.filter((t) => t.status === "scheduled").length,
        uploadedVideosCount: teacherVideos.length,
      },
      batches: assignedBatches.map((b) => ({
        ...b,
        className: cMap.get(b.classId) || "",
        studentsCount: batchStudents.filter((s) => s.batchId === b.id).length,
      })),
      students: batchStudents.map((s) => {
        const recs = teacherAttendance.filter((a) => a.studentId === s.id);
        const pres = recs.filter((a) => a.status === "present" || a.status === "late").length;
        const studResults = allResults.filter((r) => r.studentId === s.id);
        const avgMarks =
          studResults.length > 0
            ? Math.round(
                studResults.reduce((acc, r) => acc + Number(r.percentage), 0) / studResults.length
              )
            : null;
        return {
          ...s,
          className: s.classId ? cMap.get(s.classId) || "" : "",
          batchName: s.batchId ? bMap.get(s.batchId) || "" : "",
          attendancePct: recs.length > 0 ? Math.round((pres / recs.length) * 100) : 100,
          avgScorePct: avgMarks,
        };
      }),
      timetable: teacherTimetable.map((t) => ({
        ...t,
        className: cMap.get(t.classId) || "",
        batchName: bMap.get(t.batchId) || "",
        subjectName: sMap.get(t.subjectId) || "",
      })),
      videos: teacherVideos.map((v) => ({
        ...v,
        className: v.classId ? cMap.get(v.classId) || "All" : "All",
        subjectName: v.subjectId ? sMap.get(v.subjectId) || "General" : "General",
      })),
      assignments: teacherAssignmentsRows,
      examinations: teacherExams,
      classes: allClasses,
      subjects: allSubjects,
      notices: recentNotices,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load teacher dashboard" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireAuth(["teacher"]);
    if (!session.teacherId) {
      return NextResponse.json({ error: "Teacher profile not linked" }, { status: 404 });
    }
    const body = await request.json();

    // Teachers may ONLY update permitted personal fields (phone, bio, qualification)
    const [updated] = await db
      .update(teachers)
      .set({
        phone: body.phone,
        bio: body.bio,
        qualification: body.qualification,
        updatedAt: new Date(),
      })
      .where(eq(teachers.id, session.teacherId))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TEACHER_PROFILE_UPDATED",
      entityType: "teacher",
      entityId: session.teacherId,
    });

    return NextResponse.json({ teacher: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
