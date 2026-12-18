import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  classes,
  parentsGuardians,
  profiles,
  studentFeeAccounts,
  students,
  users,
} from "@/db/schema";
import { AuthError, hashPassword, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const rows: Array<{
      fullName: string;
      email: string;
      parentName: string;
      parentPhone: string;
      className: string;
      gender?: string;
    }> = Array.isArray(body.rows) ? body.rows : [];

    if (rows.length === 0) {
      return NextResponse.json({ error: "No student rows provided" }, { status: 400 });
    }

    const [allClasses, currentAy] = await Promise.all([
      db.select().from(classes),
      db.select().from(academicYears).where(eq(academicYears.isCurrent, true)).limit(1),
    ]);

    const defaultPass = await hashPassword("Student@123");
    let imported = 0;
    const errors: string[] = [];

    for (const r of rows.slice(0, 100)) {
      if (!r.fullName || !r.email || !r.parentName || !r.parentPhone) {
        errors.push(`Skipped row (${r.fullName || "unknown"}): missing required fields`);
        continue;
      }
      const email = r.email.toLowerCase().trim();
      const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (exists) {
        errors.push(`Skipped ${email}: email already exists`);
        continue;
      }

      const matchedClass =
        allClasses.find((c) => c.name.toLowerCase().includes((r.className || "").toLowerCase())) ||
        allClasses[0];

      const code = `EA-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;

      await db.transaction(async (tx) => {
        const [u] = await tx
          .insert(users)
          .values({ email, phone: r.parentPhone, passwordHash: defaultPass, role: "student", status: "active" })
          .returning();
        await tx.insert(profiles).values({ userId: u.id, fullName: r.fullName.trim(), gender: r.gender || "Male" });
        const [p] = await tx.insert(parentsGuardians).values({ fullName: r.parentName.trim(), phone: r.parentPhone.trim() }).returning();
        const [st] = await tx
          .insert(students)
          .values({
            userId: u.id,
            studentCode: code,
            fullName: r.fullName.trim(),
            email,
            phone: r.parentPhone.trim(),
            classId: matchedClass?.id || null,
            academicYearId: currentAy[0]?.id || null,
            parentId: p.id,
            parentName: r.parentName.trim(),
            parentPhone: r.parentPhone.trim(),
            admissionDate: new Date().toISOString().slice(0, 10),
            status: "active",
          })
          .returning();

        if (currentAy[0] && matchedClass) {
          const fee = Number(matchedClass.tuitionFeeAnnual || 0);
          await tx.insert(studentFeeAccounts).values({
            studentId: st.id,
            academicYearId: currentAy[0].id,
            totalFee: fee.toFixed(2),
            netPayable: fee.toFixed(2),
            paidAmount: "0.00",
            pendingAmount: fee.toFixed(2),
            status: fee > 0 ? "pending" : "paid",
          });
        }
      });

      imported += 1;
    }

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "STUDENTS_BULK_IMPORTED",
      entityType: "student",
      details: { imported, skipped: errors.length },
    });

    return NextResponse.json({ imported, errors });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Bulk import failed" }, { status: 500 });
  }
}
