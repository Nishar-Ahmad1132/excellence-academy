import { NextResponse } from "next/server";
import { desc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  admissionEnquiries,
  attendance,
  batches,
  classes,
  examinations,
  feePayments,
  notices,
  studentFeeAccounts,
  students,
  teachers,
  videos,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["admin"]);
    const today = new Date().toISOString().slice(0, 10);

    const [
      allStudents,
      allTeachers,
      allClasses,
      allBatches,
      todayAttendance,
      recentAttendance,
      feeAccounts,
      payments,
      upcomingExams,
      recentNotices,
      recentEnquiries,
      pendingVideos,
    ] = await Promise.all([
      db.select().from(students).orderBy(desc(students.createdAt)),
      db.select().from(teachers),
      db.select().from(classes).orderBy(classes.displayOrder),
      db.select().from(batches),
      db.select().from(attendance).where(eq(attendance.attendanceDate, today)),
      db
        .select()
        .from(attendance)
        .where(gte(attendance.attendanceDate, new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10))),
      db.select().from(studentFeeAccounts),
      db.select().from(feePayments).where(eq(feePayments.status, "completed")),
      db
        .select()
        .from(examinations)
        .where(gte(examinations.examDate, today))
        .orderBy(examinations.examDate)
        .limit(5),
      db.select().from(notices).orderBy(desc(notices.createdAt)).limit(5),
      db.select().from(admissionEnquiries).orderBy(desc(admissionEnquiries.createdAt)).limit(5),
      db.select({ id: videos.id }).from(videos).where(eq(videos.approvalStatus, "pending")),
    ]);

    const activeStudents = allStudents.filter((s) => s.status === "active").length;
    const totalCollected = feeAccounts.reduce((acc, a) => acc + Number(a.paidAmount || 0), 0);
    const totalPending = feeAccounts.reduce((acc, a) => acc + Number(a.pendingAmount || 0), 0);

    const presentToday = todayAttendance.filter(
      (a) => a.status === "present" || a.status === "late"
    ).length;
    const todayAttendancePct =
      todayAttendance.length > 0 ? Math.round((presentToday / todayAttendance.length) * 100) : 0;

    // Class-wise student distribution
    const classDist = allClasses
      .map((c) => ({
        label: c.name.replace(" Standard", ""),
        value: allStudents.filter((s) => s.classId === c.id).length,
      }))
      .filter((item) => item.value > 0);

    // Fee status breakdown
    const feeStatusBreakdown = [
      {
        label: "Paid",
        value: feeAccounts.filter((f) => f.status === "paid").length,
        color: "#16A34A",
      },
      {
        label: "Partial",
        value: feeAccounts.filter((f) => f.status === "partial").length,
        color: "#F59E0B",
      },
      {
        label: "Pending",
        value: feeAccounts.filter((f) => f.status === "pending").length,
        color: "#2563EB",
      },
      {
        label: "Overdue",
        value: feeAccounts.filter((f) => f.status === "overdue").length,
        color: "#DC2626",
      },
    ];

    // Monthly fee collection chart (grouped by YYYY-MM)
    const monthBuckets = new Map<string, number>();
    for (const p of payments) {
      const m = p.paymentDate.slice(0, 7);
      monthBuckets.set(m, (monthBuckets.get(m) || 0) + Number(p.amount || 0));
    }
    const monthlyFeeCollection = Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, value]) => ({ label: month, value: Math.round(value) }));

    // Attendance trend (last 7 dates)
    const attByDate = new Map<string, { present: number; total: number }>();
    for (const rec of recentAttendance) {
      const curr = attByDate.get(rec.attendanceDate) || { present: 0, total: 0 };
      curr.total += 1;
      if (rec.status === "present" || rec.status === "late") curr.present += 1;
      attByDate.set(rec.attendanceDate, curr);
    }
    const attendanceTrend = Array.from(attByDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, stats]) => ({
        label: date.slice(5),
        value: stats.total > 0 ? Math.round((stats.present / stats.total) * 100) : 0,
      }));

    return NextResponse.json({
      stats: {
        totalStudents: allStudents.length,
        activeStudents,
        totalTeachers: allTeachers.length,
        totalClasses: allClasses.length,
        totalBatches: allBatches.length,
        todayAttendancePct,
        todayMarkedCount: todayAttendance.length,
        pendingFees: totalPending,
        feesCollected: totalCollected,
        upcomingTestsCount: upcomingExams.length,
        pendingVideosCount: pendingVideos.length,
        newEnquiriesCount: recentEnquiries.filter((e) => e.status === "new").length,
      },
      charts: {
        classDistribution: classDist,
        monthlyFeeCollection,
        attendanceTrend,
        feeStatusBreakdown,
      },
      recentAdmissions: allStudents.slice(0, 5),
      recentNotices,
      upcomingExams,
      recentEnquiries,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Admin overview error:", error);
    return NextResponse.json({ error: "Failed to load admin overview" }, { status: 500 });
  }
}
