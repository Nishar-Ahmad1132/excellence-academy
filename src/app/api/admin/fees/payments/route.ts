import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  classes,
  feePayments,
  feeReceipts,
  studentFeeAccounts,
  students,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordPaymentSchema } from "@/lib/validators";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.id, d.studentId))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const cls = student.classId
      ? (await db.select().from(classes).where(eq(classes.id, student.classId)).limit(1))[0]
      : undefined;

    const result = await db.transaction(async (tx) => {
      let [account] = await tx
        .select()
        .from(studentFeeAccounts)
        .where(eq(studentFeeAccounts.studentId, student.id))
        .limit(1);

      if (!account) {
        const defaultFee = Number(cls?.tuitionFeeAnnual || d.amount);
        [account] = await tx
          .insert(studentFeeAccounts)
          .values({
            studentId: student.id,
            academicYearId: student.academicYearId,
            totalFee: defaultFee.toFixed(2),
            netPayable: defaultFee.toFixed(2),
            paidAmount: "0.00",
            pendingAmount: defaultFee.toFixed(2),
            status: "pending",
          })
          .returning();
      }

      const netPayable = Number(account.netPayable);
      const newPaid = Number(account.paidAmount) + d.amount;
      const newPending = Math.max(0, netPayable - newPaid);
      const newStatus =
        newPending <= 0 ? "paid" : newPaid > 0 ? "partial" : "pending";

      const [payment] = await tx
        .insert(feePayments)
        .values({
          accountId: account.id,
          studentId: student.id,
          amount: d.amount.toFixed(2),
          paymentDate: d.paymentDate,
          paymentMethod: d.paymentMethod,
          referenceNumber: d.referenceNumber || null,
          status: "completed",
          recordedBy: session.userId,
          remarks: d.remarks || null,
        })
        .returning();

      await tx
        .update(studentFeeAccounts)
        .set({
          paidAmount: newPaid.toFixed(2),
          pendingAmount: newPending.toFixed(2),
          status: newStatus,
          updatedAt: new Date(),
        })
        .where(eq(studentFeeAccounts.id, account.id));

      const receiptNumber = `EA-REC-${new Date().getFullYear()}-${String(
        Math.floor(10000 + Math.random() * 90000)
      )}`;

      const [receipt] = await tx
        .insert(feeReceipts)
        .values({
          paymentId: payment.id,
          receiptNumber,
          studentId: student.id,
          amountPaid: d.amount.toFixed(2),
          balanceAfter: newPending.toFixed(2),
          issuedBy: session.userId,
          metadataJson: {
            studentCode: student.studentCode,
            studentName: student.fullName,
            className: cls?.name || "",
            paymentMethod: d.paymentMethod,
          },
        })
        .returning();

      return { payment, receipt, newPending };
    });

    await createNotification({
      userId: student.userId,
      title: "Fee Payment Recorded",
      message: `Payment of ₹${d.amount} received (${result.receipt.receiptNumber}). Remaining balance: ₹${result.newPending}.`,
      type: "fee",
      linkUrl: "/student/fees",
    });

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "FEE_PAYMENT_RECORDED",
      entityType: "fee_payment",
      entityId: result.payment.id,
      details: {
        studentId: student.id,
        amount: d.amount,
        receiptNumber: result.receipt.receiptNumber,
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Record payment error:", error);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}
