import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  assignments,
  batches,
  classes,
  examResults,
  examinations,
  homeworkSubmissions,
  students,
  subjects,
  teachers,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { createNotification, notifyUsersByRole, recordAuditLog } from "@/lib/audit";
import { computeGrade } from "@/lib/utils";

export async function GET() {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const [
      allAssignments,
      allExams,
      allResults,
      allSubmissions,
      allClasses,
      allBatches,
      allSubjects,
      allTeachers,
      allStudents,
    ] = await Promise.all([
      db.select().from(assignments).orderBy(desc(assignments.createdAt)),
      db.select().from(examinations).orderBy(desc(examinations.examDate)),
      db.select().from(examResults),
      db.select().from(homeworkSubmissions),
      db.select().from(classes),
      db.select().from(batches),
      db.select().from(subjects),
      db.select().from(teachers),
      db.select().from(students),
    ]);

    const cMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const bMap = new Map(allBatches.map((b) => [b.id, b.name]));
    const sMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    const tMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));
    const stMap = new Map(allStudents.map((s) => [s.id, s]));

    const teacherBatches =
      session.role === "teacher"
        ? allBatches.filter((b) => b.primaryTeacherId === session.teacherId).map((b) => b.id)
        : null;

    const filteredAssignments = allAssignments
      .filter((a) =>
        session.role === "admin"
          ? true
          : a.teacherId === session.teacherId ||
            (a.batchId && teacherBatches?.includes(a.batchId))
      )
      .map((a) => ({
        ...a,
        className: cMap.get(a.classId) || "",
        batchName: a.batchId ? bMap.get(a.batchId) || "All Batches" : "All Batches",
        subjectName: a.subjectId ? sMap.get(a.subjectId) || "General" : "General",
        teacherName: a.teacherId ? tMap.get(a.teacherId) || "Faculty" : "Faculty",
        submissionsCount: allSubmissions.filter((sub) => sub.assignmentId === a.id).length,
      }));

    const filteredExams = allExams
      .filter((e) =>
        session.role === "admin"
          ? true
          : e.createdBy === session.userId ||
            (e.batchId && teacherBatches?.includes(e.batchId))
      )
      .map((e) => ({
        ...e,
        className: cMap.get(e.classId) || "",
        batchName: e.batchId ? bMap.get(e.batchId) || "All Batches" : "All Batches",
        subjectName: e.subjectId ? sMap.get(e.subjectId) || "General" : "General",
        results: allResults
          .filter((r) => r.examinationId === e.id)
          .map((r) => ({
            ...r,
            studentName: stMap.get(r.studentId)?.fullName || "",
            studentCode: stMap.get(r.studentId)?.studentCode || "",
          })),
      }));

    return NextResponse.json({
      assignments: filteredAssignments,
      examinations: filteredExams,
      students: allStudents,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load academic records" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const body = await request.json();

    if (body.kind === "assignment") {
      const [created] = await db
        .insert(assignments)
        .values({
          title: String(body.title),
          description: String(body.description),
          type: body.type || "homework",
          classId: String(body.classId),
          batchId: body.batchId || null,
          subjectId: body.subjectId || null,
          teacherId: body.teacherId || session.teacherId || null,
          attachmentUrl: body.attachmentUrl || null,
          dueDate: body.dueDate || null,
          maxMarks: Number(body.maxMarks || 20),
          status: "active",
        })
        .returning();

      await notifyUsersByRole("student", {
        title: `New ${created.type === "study_material" ? "Study Material" : "Homework"}: ${created.title}`,
        message: created.description.slice(0, 120),
        type: "assignment",
        linkUrl: "/student/learning",
      });

      await recordAuditLog({
        actorId: session.userId,
        actorRole: session.role,
        action: "ASSIGNMENT_CREATED",
        entityType: "assignment",
        entityId: created.id,
      });

      return NextResponse.json({ assignment: created }, { status: 201 });
    }

    if (body.kind === "examination") {
      const [created] = await db
        .insert(examinations)
        .values({
          title: String(body.title),
          examType: body.examType || "unit_test",
          classId: String(body.classId),
          batchId: body.batchId || null,
          subjectId: body.subjectId || null,
          examDate: String(body.examDate),
          startTime: body.startTime || "10:00",
          endTime: body.endTime || "11:30",
          maxMarks: Number(body.maxMarks || 50),
          passingMarks: Number(body.passingMarks || 18),
          roomNumber: body.roomNumber || null,
          syllabus: body.syllabus || null,
          status: "scheduled",
          createdBy: session.userId,
        })
        .returning();

      await notifyUsersByRole("student", {
        title: `Upcoming Test Scheduled: ${created.title}`,
        message: `Date: ${created.examDate} (${created.startTime}–${created.endTime})`,
        type: "exam",
        linkUrl: "/student/results",
      });

      await recordAuditLog({
        actorId: session.userId,
        actorRole: session.role,
        action: "EXAM_SCHEDULED",
        entityType: "examination",
        entityId: created.id,
      });

      return NextResponse.json({ examination: created }, { status: 201 });
    }

    if (body.kind === "marks") {
      const examinationId = String(body.examinationId);
      const entries: Array<{
        studentId: string;
        marksObtained: number;
        isAbsent?: boolean;
        remarks?: string;
      }> = body.entries || [];

      const [exam] = await db
        .select()
        .from(examinations)
        .where(eq(examinations.id, examinationId))
        .limit(1);

      if (!exam) {
        return NextResponse.json({ error: "Examination not found" }, { status: 404 });
      }

      const allStudents = await db.select().from(students);

      await db.transaction(async (tx) => {
        for (const entry of entries) {
          const marks = entry.isAbsent ? 0 : Number(entry.marksObtained);
          const pct = exam.maxMarks > 0 ? (marks / exam.maxMarks) * 100 : 0;
          const grade = entry.isAbsent ? "AB" : computeGrade(pct);

          const [existing] = await tx
            .select()
            .from(examResults)
            .where(
              and(
                eq(examResults.examinationId, examinationId),
                eq(examResults.studentId, entry.studentId)
              )
            )
            .limit(1);

          if (existing) {
            await tx
              .update(examResults)
              .set({
                marksObtained: marks.toFixed(2),
                maxMarks: exam.maxMarks,
                percentage: pct.toFixed(2),
                grade,
                remarks: entry.remarks || null,
                isAbsent: Boolean(entry.isAbsent),
                enteredBy: session.userId,
                updatedAt: new Date(),
              })
              .where(eq(examResults.id, existing.id));
          } else {
            await tx.insert(examResults).values({
              examinationId,
              studentId: entry.studentId,
              marksObtained: marks.toFixed(2),
              maxMarks: exam.maxMarks,
              percentage: pct.toFixed(2),
              grade,
              remarks: entry.remarks || null,
              isAbsent: Boolean(entry.isAbsent),
              enteredBy: session.userId,
            });
          }
        }

        await tx
          .update(examinations)
          .set({ status: "results_published" })
          .where(eq(examinations.id, examinationId));
      });

      for (const entry of entries) {
        const st = allStudents.find((s) => s.id === entry.studentId);
        if (st) {
          await createNotification({
            userId: st.userId,
            title: `Results Published: ${exam.title}`,
            message: entry.isAbsent
              ? "Marked absent for this assessment."
              : `You scored ${entry.marksObtained}/${exam.maxMarks}. View your detailed report.`,
            type: "exam",
            linkUrl: "/student/results",
          });
        }
      }

      await recordAuditLog({
        actorId: session.userId,
        actorRole: session.role,
        action: "EXAM_MARKS_ENTERED",
        entityType: "examination",
        entityId: examinationId,
        details: { entriesCount: entries.length },
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown academic operation" }, { status: 400 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Academic operation failed" }, { status: 500 });
  }
}
