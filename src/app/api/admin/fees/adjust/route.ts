import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { studentFeeAccounts } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const accountId = String(body.accountId || "");
    if (!accountId) {
      return NextResponse.json({ error: "Fee account ID required" }, { status: 400 });
    }

    const [account] = await db
      .select()
      .from(studentFeeAccounts)
      .where(eq(studentFeeAccounts.id, accountId))
      .limit(1);
    if (!account) {
      return NextResponse.json({ error: "Fee account not found" }, { status: 404 });
    }

    const totalFee =
      body.totalFee !== undefined ? Number(body.totalFee) : Number(account.totalFee);
    const discountAmount =
      body.discountAmount !== undefined
        ? Number(body.discountAmount)
        : Number(account.discountAmount);
    const scholarshipAmount =
      body.scholarshipAmount !== undefined
        ? Number(body.scholarshipAmount)
        : Number(account.scholarshipAmount);
    const additionalCharges =
      body.additionalCharges !== undefined
        ? Number(body.additionalCharges)
        : Number(account.additionalCharges);

    const netPayable = Math.max(
      0,
      totalFee + additionalCharges - discountAmount - scholarshipAmount
    );
    const paid = Number(account.paidAmount);
    const pendingAmount = Math.max(0, netPayable - paid);
    const status =
      pendingAmount <= 0 ? "paid" : paid > 0 ? "partial" : body.status || "pending";

    const [updated] = await db
      .update(studentFeeAccounts)
      .set({
        totalFee: totalFee.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        scholarshipAmount: scholarshipAmount.toFixed(2),
        additionalCharges: additionalCharges.toFixed(2),
        netPayable: netPayable.toFixed(2),
        pendingAmount: pendingAmount.toFixed(2),
        nextDueDate: body.nextDueDate ?? account.nextDueDate,
        status,
        notes: body.notes ?? account.notes,
        updatedAt: new Date(),
      })
      .where(eq(studentFeeAccounts.id, accountId))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "FEE_ACCOUNT_ADJUSTED",
      entityType: "student_fee_account",
      entityId: accountId,
      details: { totalFee, discountAmount, scholarshipAmount, additionalCharges, netPayable },
    });

    return NextResponse.json({ account: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to adjust fee account" }, { status: 500 });
  }
}
