import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { db } from "@/db";
import {
  admissionEnquiries,
  attendance,
  batches,
  classes,
  examResults,
  examinations,
  feePayments,
  studentFeeAccounts,
  students,
  teachers,
  timetable,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(["admin"]);
    const type = request.nextUrl.searchParams.get("type") || "students";
    const format = request.nextUrl.searchParams.get("format") || "csv";
    const classId = request.nextUrl.searchParams.get("classId") || "";
    const batchId = request.nextUrl.searchParams.get("batchId") || "";
    const from = request.nextUrl.searchParams.get("from") || "";
    const to = request.nextUrl.searchParams.get("to") || "";

    const [
      allStudents,
      allClasses,
      allBatches,
      allAttendance,
      allFeeAccounts,
      allPayments,
      allExams,
      allResults,
      allEnquiries,
      allTimetable,
      allTeachers,
    ] = await Promise.all([
      db.select().from(students),
      db.select().from(classes),
      db.select().from(batches),
      db.select().from(attendance),
      db.select().from(studentFeeAccounts),
      db.select().from(feePayments),
      db.select().from(examinations),
      db.select().from(examResults),
      db.select().from(admissionEnquiries),
      db.select().from(timetable),
      db.select().from(teachers),
    ]);

    const cMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const bMap = new Map(allBatches.map((b) => [b.id, b.name]));
    const sMap = new Map(allStudents.map((s) => [s.id, s]));
    const tMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));
    const eMap = new Map(allExams.map((e) => [e.id, e]));

    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let title = "Report";

    if (type === "students" || type === "class_students" || type === "batch_students") {
      title = "Students Directory";
      headers = ["Student ID", "Full Name", "Class", "Batch", "Roll No", "Parent Name", "Parent Phone", "Status"];
      rows = allStudents
        .filter((s) => (!classId || s.classId === classId) && (!batchId || s.batchId === batchId))
        .map((s) => [
          s.studentCode,
          s.fullName,
          s.classId ? cMap.get(s.classId) || "" : "",
          s.batchId ? bMap.get(s.batchId) || "" : "",
          s.rollNumber || "",
          s.parentName,
          s.parentPhone,
          s.status,
        ]);
    } else if (type === "attendance") {
      title = "Attendance Report";
      headers = ["Date", "Student ID", "Student Name", "Batch", "Status", "Remarks"];
      rows = allAttendance
        .filter((a) => {
          if (batchId && a.batchId !== batchId) return false;
          if (from && a.attendanceDate < from) return false;
          if (to && a.attendanceDate > to) return false;
          return true;
        })
        .map((a) => [
          a.attendanceDate,
          sMap.get(a.studentId)?.studentCode || "",
          sMap.get(a.studentId)?.fullName || "",
          bMap.get(a.batchId) || "",
          a.status,
          a.remarks || "",
        ]);
    } else if (type === "fee_collection") {
      title = "Fee Collection Report";
      headers = ["Payment Date", "Student ID", "Student Name", "Amount (INR)", "Method", "Reference", "Status"];
      rows = allPayments
        .filter((p) => (!from || p.paymentDate >= from) && (!to || p.paymentDate <= to))
        .map((p) => [
          p.paymentDate,
          sMap.get(p.studentId)?.studentCode || "",
          sMap.get(p.studentId)?.fullName || "",
          Number(p.amount),
          p.paymentMethod,
          p.referenceNumber || "",
          p.status,
        ]);
    } else if (type === "pending_fees") {
      title = "Pending Fees Report";
      headers = ["Student ID", "Student Name", "Class", "Parent Phone", "Net Payable", "Paid", "Pending", "Status"];
      rows = allFeeAccounts
        .filter((f) => Number(f.pendingAmount) > 0)
        .map((f) => {
          const st = sMap.get(f.studentId);
          return [
            st?.studentCode || "",
            st?.fullName || "",
            st?.classId ? cMap.get(st.classId) || "" : "",
            st?.parentPhone || "",
            Number(f.netPayable),
            Number(f.paidAmount),
            Number(f.pendingAmount),
            f.status,
          ];
        });
    } else if (type === "exam_results") {
      title = "Examination Results Report";
      headers = ["Examination", "Date", "Student ID", "Student Name", "Marks", "Max Marks", "Percentage", "Grade"];
      rows = allResults.map((r) => {
        const exam = eMap.get(r.examinationId);
        const st = sMap.get(r.studentId);
        return [
          exam?.title || "",
          exam?.examDate || "",
          st?.studentCode || "",
          st?.fullName || "",
          Number(r.marksObtained),
          r.maxMarks,
          Number(r.percentage),
          r.grade || "",
        ];
      });
    } else if (type === "enquiries") {
      title = "Admission Enquiries Report";
      headers = ["Student Name", "Parent Name", "Phone", "Interested Class", "Status", "Follow Up", "Created At"];
      rows = allEnquiries.map((e) => [
        e.studentName,
        e.parentName,
        e.phone,
        e.interestedClass,
        e.status,
        e.followUpDate || "",
        e.createdAt.toISOString().slice(0, 10),
      ]);
    } else if (type === "timetable") {
      title = "Teacher Timetable Report";
      headers = ["Day", "Start", "End", "Class", "Batch", "Teacher", "Room", "Status"];
      rows = allTimetable.map((tt) => [
        tt.dayOfWeek,
        tt.startTime,
        tt.endTime,
        cMap.get(tt.classId) || "",
        bMap.get(tt.batchId) || "",
        tMap.get(tt.teacherId) || "",
        tt.roomNumber,
        tt.status,
      ]);
    }

    if (format === "json") {
      return NextResponse.json({ title, headers, rows });
    }

    if (format === "xlsx") {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(title);
      sheet.addRow(headers);
      sheet.getRow(1).font = { bold: true };
      rows.forEach((r) => sheet.addRow(r));
      const buffer = await workbook.xlsx.writeBuffer();
      return new NextResponse(Buffer.from(buffer), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="excellence-${type}.xlsx"`,
        },
      });
    }

    const csvEscape = (v: string | number) => {
      const s = String(v ?? "");
      return s.includes(",") || s.includes('"') || s.includes("\n")
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const csv = [headers.map(csvEscape).join(","), ...rows.map((r) => r.map(csvEscape).join(","))].join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="excellence-${type}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Report generation failed" }, { status: 500 });
  }
}
