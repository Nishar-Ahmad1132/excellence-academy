import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  feePayments,
  feeReceipts,
  feeStructures,
  studentFeeAccounts,
  students,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["admin"]);

    const [accounts, payments, receipts, structures, allStudents, allClasses] =
      await Promise.all([
        db.select().from(studentFeeAccounts),
        db.select().from(feePayments).orderBy(desc(feePayments.paymentDate)),
        db.select().from(feeReceipts).orderBy(desc(feeReceipts.issuedAt)),
        db.select().from(feeStructures),
        db.select().from(students),
        db.select().from(classes),
      ]);

    const studentMap = new Map(allStudents.map((s) => [s.id, s]));
    const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const receiptByPayment = new Map(receipts.map((r) => [r.paymentId, r]));

    const enrichedAccounts = accounts.map((a) => {
      const st = studentMap.get(a.studentId);
      return {
        ...a,
        studentName: st?.fullName || "Unknown",
        studentCode: st?.studentCode || "",
        parentPhone: st?.parentPhone || "",
        className: st?.classId ? classMap.get(st.classId) || "" : "",
      };
    });

    const enrichedPayments = payments.map((p) => {
      const st = studentMap.get(p.studentId);
      const rec = receiptByPayment.get(p.id);
      return {
        ...p,
        studentName: st?.fullName || "Unknown",
        studentCode: st?.studentCode || "",
        className: st?.classId ? classMap.get(st.classId) || "" : "",
        receiptNumber: rec?.receiptNumber || null,
        balanceAfter: rec?.balanceAfter || null,
      };
    });

    const totalCollected = accounts.reduce((acc, a) => acc + Number(a.paidAmount || 0), 0);
    const totalPending = accounts.reduce((acc, a) => acc + Number(a.pendingAmount || 0), 0);

    return NextResponse.json({
      summary: {
        totalCollected,
        totalPending,
        totalAccounts: accounts.length,
        overdueCount: accounts.filter((a) => a.status === "overdue").length,
      },
      accounts: enrichedAccounts,
      payments: enrichedPayments,
      structures,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load fee data" }, { status: 500 });
  }
}
