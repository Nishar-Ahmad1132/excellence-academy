import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  attendance,
  batches,
  classes,
  examResults,
  examinations,
  feePayments,
  feeReceipts,
  homeworkSubmissions,
  notices,
  studentFeeAccounts,
  students,
  subjects,
  teachers,
  timetable,
  videos,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    const session = await requireAuth(["student", "admin"]);

    const [student] = session.studentId
      ? await db.select().from(students).where(eq(students.id, session.studentId)).limit(1)
      : await db.select().from(students).limit(1);

    if (!student) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    const now = new Date();
    const todayName = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(now);

    const [
      clsRows,
      batchRows,
      allSubjects,
      allTeachers,
      attendanceRows,
      feeAccounts,
      payments,
      receipts,
      batchTimetable,
      classAssignments,
      submissions,
      allExams,
      studentResults,
      activeNotices,
      approvedVideos,
    ] = await Promise.all([
      student.classId
        ? db.select().from(classes).where(eq(classes.id, student.classId)).limit(1)
        : Promise.resolve([]),
      student.batchId
        ? db.select().from(batches).where(eq(batches.id, student.batchId)).limit(1)
        : Promise.resolve([]),
      db.select().from(subjects),
      db.select().from(teachers),
      db
        .select()
        .from(attendance)
        .where(eq(attendance.studentId, student.id))
        .orderBy(desc(attendance.attendanceDate)),
      db.select().from(studentFeeAccounts).where(eq(studentFeeAccounts.studentId, student.id)),
      db
        .select()
        .from(feePayments)
        .where(eq(feePayments.studentId, student.id))
        .orderBy(desc(feePayments.paymentDate)),
      db.select().from(feeReceipts).where(eq(feeReceipts.studentId, student.id)),
      student.batchId
        ? db.select().from(timetable).where(eq(timetable.batchId, student.batchId))
        : Promise.resolve([]),
      student.classId
        ? db.select().from(assignments).where(eq(assignments.classId, student.classId)).orderBy(desc(assignments.createdAt))
        : Promise.resolve([]),
      db.select().from(homeworkSubmissions).where(eq(homeworkSubmissions.studentId, student.id)),
      student.classId
        ? db.select().from(examinations).where(eq(examinations.classId, student.classId)).orderBy(desc(examinations.examDate))
        : Promise.resolve([]),
      db.select().from(examResults).where(eq(examResults.studentId, student.id)),
      db
        .select()
        .from(notices)
        .where(
          and(
            eq(notices.status, "published"),
            or(isNull(notices.expiryAt), gt(notices.expiryAt, now))
          )
        )
        .orderBy(desc(notices.publishAt))
        .limit(12),
      db
        .select()
        .from(videos)
        .where(and(eq(videos.approvalStatus, "approved"), eq(videos.isPublished, true)))
        .orderBy(desc(videos.createdAt)),
    ]);

    const sMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    const tMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));
    const recMap = new Map(receipts.map((r) => [r.paymentId, r]));
    const subMap = new Map(submissions.map((s) => [s.assignmentId, s]));
    const eMap = new Map(allExams.map((e) => [e.id, e]));

    const presentDays = attendanceRows.filter((a) => a.status === "present").length;
    const lateDays = attendanceRows.filter((a) => a.status === "late").length;
    const absentDays = attendanceRows.filter((a) => a.status === "absent").length;
    const totalDays = attendanceRows.length;
    const attendancePct =
      totalDays > 0 ? Math.round(((presentDays + lateDays) / totalDays) * 100) : 100;

    const enrichedTimetable = batchTimetable.map((slot) => ({
      ...slot,
      subjectName: sMap.get(slot.subjectId) || "Subject",
      teacherName: tMap.get(slot.teacherId) || "Faculty",
    }));

    const studentVideos = approvedVideos
      .filter((v) => !v.classId || v.classId === student.classId)
      .map((v) => ({
        ...v,
        subjectName: v.subjectId ? sMap.get(v.subjectId) || "General" : "General",
        teacherName: v.teacherId ? tMap.get(v.teacherId) || "Faculty" : "Faculty",
      }));

    const resultsWithExam = studentResults.map((r) => {
      const ex = eMap.get(r.examinationId);
      return {
        ...r,
        examTitle: ex?.title || "Assessment",
        examDate: ex?.examDate || "",
        subjectName: ex?.subjectId ? sMap.get(ex.subjectId) || "General" : "General",
      };
    });

    const overallPct =
      resultsWithExam.length > 0
        ? Math.round(
            resultsWithExam.reduce((acc, r) => acc + Number(r.percentage), 0) /
              resultsWithExam.length
          )
        : null;

    return NextResponse.json({
      student: {
        ...student,
        className: clsRows[0]?.name || "Unassigned",
        batchName: batchRows[0]?.name || "Unassigned",
        batchTiming: batchRows[0]
          ? `${batchRows[0].startTime} – ${batchRows[0].endTime} (${batchRows[0].roomNumber})`
          : "",
      },
      attendance: {
        percentage: attendancePct,
        totalDays,
        presentDays,
        lateDays,
        absentDays,
        history: attendanceRows,
      },
      fees: {
        account: feeAccounts[0] || null,
        payments: payments.map((p) => ({
          ...p,
          receiptNumber: recMap.get(p.id)?.receiptNumber || null,
          balanceAfter: recMap.get(p.id)?.balanceAfter || null,
        })),
      },
      timetable: {
        todayName,
        todaySlots: enrichedTimetable.filter((t) => t.dayOfWeek === todayName),
        weeklySlots: enrichedTimetable,
      },
      assignments: classAssignments
        .filter((a) => !a.batchId || a.batchId === student.batchId)
        .map((a) => ({
          ...a,
          subjectName: a.subjectId ? sMap.get(a.subjectId) || "General" : "General",
          teacherName: a.teacherId ? tMap.get(a.teacherId) || "Faculty" : "Faculty",
          submission: subMap.get(a.id) || null,
        })),
      examinations: allExams.filter((e) => !e.batchId || e.batchId === student.batchId),
      results: resultsWithExam,
      overallScorePct: overallPct,
      notices: activeNotices,
      videos: studentVideos,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load student dashboard" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["student"]);
    if (!session.studentId) {
      return NextResponse.json({ error: "Student profile required" }, { status: 403 });
    }
    const body = await request.json();
    const assignmentId = String(body.assignmentId || "");
    const content = String(body.content || "").trim();

    if (!assignmentId || !content) {
      return NextResponse.json(
        { error: "Assignment ID and submission answer are required" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(homeworkSubmissions)
      .where(
        and(
          eq(homeworkSubmissions.assignmentId, assignmentId),
          eq(homeworkSubmissions.studentId, session.studentId)
        )
      )
      .limit(1);

    if (existing) {
      const [updated] = await db
        .update(homeworkSubmissions)
        .set({ content, submittedAt: new Date() })
        .where(eq(homeworkSubmissions.id, existing.id))
        .returning();
      return NextResponse.json({ submission: updated });
    }

    const [created] = await db
      .insert(homeworkSubmissions)
      .values({
        assignmentId,
        studentId: session.studentId,
        content,
        attachmentUrl: body.attachmentUrl || null,
        status: "submitted",
      })
      .returning();

    return NextResponse.json({ submission: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Submission failed" }, { status: 500 });
  }
}
