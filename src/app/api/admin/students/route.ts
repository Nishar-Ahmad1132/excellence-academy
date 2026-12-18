import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  academicYears,
  batches,
  classes,
  parentsGuardians,
  profiles,
  studentEnrollments,
  studentFeeAccounts,
  students,
  users,
} from "@/db/schema";
import { AuthError, hashPassword, requireAuth } from "@/lib/auth";
import { createStudentSchema } from "@/lib/validators";
import { createNotification, recordAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(["admin", "teacher"]);
    const search = (request.nextUrl.searchParams.get("search") || "").trim().toLowerCase();
    const classId = request.nextUrl.searchParams.get("classId") || "";
    const batchId = request.nextUrl.searchParams.get("batchId") || "";
    const status = request.nextUrl.searchParams.get("status") || "";

    const [allStudents, allClasses, allBatches, allFeeAccounts] = await Promise.all([
      db.select().from(students).orderBy(desc(students.createdAt)),
      db.select().from(classes),
      db.select().from(batches),
      db.select().from(studentFeeAccounts),
    ]);

    const classMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const batchMap = new Map(allBatches.map((b) => [b.id, b.name]));
    const feeMap = new Map(allFeeAccounts.map((f) => [f.studentId, f]));

    const enriched = allStudents
      .map((s) => {
        const fee = feeMap.get(s.id);
        return {
          ...s,
          className: s.classId ? classMap.get(s.classId) || "Unassigned" : "Unassigned",
          batchName: s.batchId ? batchMap.get(s.batchId) || "Unassigned" : "Unassigned",
          totalFee: Number(fee?.netPayable || 0),
          paidAmount: Number(fee?.paidAmount || 0),
          pendingAmount: Number(fee?.pendingAmount || 0),
          feeStatus: fee?.status || "pending",
        };
      })
      .filter((s) => {
        if (classId && s.classId !== classId) return false;
        if (batchId && s.batchId !== batchId) return false;
        if (status && s.status !== status) return false;
        if (search) {
          const hay = `${s.fullName} ${s.studentCode} ${s.email} ${s.parentName} ${s.parentPhone}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      });

    return NextResponse.json({ students: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("GET students error:", error);
    return NextResponse.json({ error: "Failed to load students" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid student data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase();

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser) {
      return NextResponse.json(
        { error: "A user with this email already exists." },
        { status: 409 }
      );
    }

    const [cls] = await db
      .select()
      .from(classes)
      .where(eq(classes.id, data.classId))
      .limit(1);
    if (!cls) {
      return NextResponse.json({ error: "Selected class not found" }, { status: 404 });
    }

    const [currentAy] = await db
      .select()
      .from(academicYears)
      .where(eq(academicYears.isCurrent, true))
      .limit(1);

    const passwordHash = await hashPassword(data.password || "Student@123");
    const studentCode = `EA-${new Date().getFullYear()}-${String(
      Math.floor(100 + Math.random() * 900)
    )}`;
    const totalFee =
      data.totalFee !== undefined ? data.totalFee : Number(cls.tuitionFeeAnnual || 0);
    const discount = data.discountAmount || 0;
    const netPayable = Math.max(0, totalFee - discount);

    const createdStudent = await db.transaction(async (tx) => {
      const [newUser] = await tx
        .insert(users)
        .values({
          email,
          phone: data.phone || data.parentPhone,
          passwordHash,
          role: "student",
          status: data.status === "active" ? "active" : "inactive",
        })
        .returning();

      await tx.insert(profiles).values({
        userId: newUser.id,
        fullName: data.fullName,
        gender: data.gender,
        dateOfBirth: data.dateOfBirth || null,
        address: data.address || null,
      });

      const [parent] = await tx
        .insert(parentsGuardians)
        .values({
          fullName: data.parentName,
          phone: data.parentPhone,
          emergencyContact: data.emergencyContact || data.parentPhone,
          address: data.address || null,
        })
        .returning();

      const [student] = await tx
        .insert(students)
        .values({
          userId: newUser.id,
          studentCode,
          fullName: data.fullName,
          dateOfBirth: data.dateOfBirth || null,
          gender: data.gender,
          phone: data.phone || null,
          email,
          address: data.address || null,
          classId: data.classId,
          batchId: data.batchId || null,
          rollNumber: data.rollNumber || null,
          academicYearId: data.academicYearId || currentAy?.id || null,
          parentId: parent.id,
          parentName: data.parentName,
          parentPhone: data.parentPhone,
          emergencyContact: data.emergencyContact || data.parentPhone,
          admissionDate: data.admissionDate || new Date().toISOString().slice(0, 10),
          status: data.status,
        })
        .returning();

      if (currentAy) {
        await tx.insert(studentEnrollments).values({
          studentId: student.id,
          classId: data.classId,
          batchId: data.batchId || null,
          academicYearId: currentAy.id,
          rollNumber: data.rollNumber || null,
          status: "active",
        });

        await tx.insert(studentFeeAccounts).values({
          studentId: student.id,
          academicYearId: currentAy.id,
          totalFee: totalFee.toFixed(2),
          discountAmount: discount.toFixed(2),
          netPayable: netPayable.toFixed(2),
          paidAmount: "0.00",
          pendingAmount: netPayable.toFixed(2),
          status: netPayable > 0 ? "pending" : "paid",
        });
      }

      return student;
    });

    await createNotification({
      userId: createdStudent.userId,
      title: "Welcome to Excellence Academy!",
      message: `Your student account (${createdStudent.studentCode}) is active for ${cls.name}.`,
      type: "system",
      linkUrl: "/student",
    });

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "STUDENT_CREATED",
      entityType: "student",
      entityId: createdStudent.id,
      details: { studentCode: createdStudent.studentCode, fullName: createdStudent.fullName },
    });

    return NextResponse.json({ student: createdStudent }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Create student error:", error);
    return NextResponse.json({ error: "Failed to create student" }, { status: 500 });
  }
}
