import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { batches, profiles, teachers, users } from "@/db/schema";
import { AuthError, hashPassword, requireAuth } from "@/lib/auth";
import { createTeacherSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["admin", "teacher"]);
    const [allTeachers, allBatches] = await Promise.all([
      db.select().from(teachers).orderBy(desc(teachers.createdAt)),
      db.select().from(batches),
    ]);

    const enriched = allTeachers.map((t) => ({
      ...t,
      assignedBatches: allBatches
        .filter((b) => b.primaryTeacherId === t.id)
        .map((b) => ({ id: b.id, name: b.name, roomNumber: b.roomNumber })),
    }));

    return NextResponse.json({ teachers: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load teachers" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();
    const parsed = createTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid teacher data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const email = d.email.toLowerCase();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    }

    const passwordHash = await hashPassword(d.password || "Teacher@123");
    const employeeCode = `EA-TCH-${Math.floor(100 + Math.random() * 900)}`;

    const created = await db.transaction(async (tx) => {
      const [u] = await tx
        .insert(users)
        .values({
          email,
          phone: d.phone,
          passwordHash,
          role: "teacher",
          status: d.status,
        })
        .returning();

      await tx.insert(profiles).values({
        userId: u.id,
        fullName: d.fullName,
        bio: d.bio || null,
      });

      const [t] = await tx
        .insert(teachers)
        .values({
          userId: u.id,
          employeeCode,
          fullName: d.fullName,
          phone: d.phone,
          email,
          designation: d.designation,
          qualification: d.qualification,
          experienceYears: d.experienceYears,
          subjectsText: d.subjectsText,
          bio: d.bio || null,
          joiningDate: d.joiningDate || new Date().toISOString().slice(0, 10),
          salary: (d.salary || 0).toFixed(2),
          isPublic: d.isPublic,
          status: d.status,
        })
        .returning();

      return t;
    });

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "TEACHER_CREATED",
      entityType: "teacher",
      entityId: created.id,
      details: { fullName: created.fullName, employeeCode: created.employeeCode },
    });

    return NextResponse.json({ teacher: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create teacher" }, { status: 500 });
  }
}
