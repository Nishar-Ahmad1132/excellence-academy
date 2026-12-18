import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { academicYears, classes, students, subjects } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { createClassSchema } from "@/lib/validators";
import { recordAuditLog } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    await requireAuth(["admin", "teacher"]);
    const [allClasses, allStudents, allSubjects, years] = await Promise.all([
      db.select().from(classes).orderBy(asc(classes.displayOrder)),
      db.select({ id: students.id, classId: students.classId }).from(students),
      db.select().from(subjects),
      db.select().from(academicYears).orderBy(asc(academicYears.startDate)),
    ]);

    const enriched = allClasses.map((c) => ({
      ...c,
      enrolledCount: allStudents.filter((s) => s.classId === c.id).length,
    }));

    return NextResponse.json({
      classes: enriched,
      subjects: allSubjects,
      academicYears: years,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load classes" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();

    if (body.resource === "academicYear") {
      const [createdYear] = await db
        .insert(academicYears)
        .values({
          name: String(body.name),
          startDate: String(body.startDate),
          endDate: String(body.endDate),
          isCurrent: Boolean(body.isCurrent),
          status: body.status || "upcoming",
        })
        .returning();
      return NextResponse.json({ academicYear: createdYear }, { status: 201 });
    }

    if (body.resource === "subject") {
      const [createdSubject] = await db
        .insert(subjects)
        .values({
          name: String(body.name),
          code: String(body.code).toUpperCase(),
          description: body.description || null,
          category: body.category || "core",
          color: body.color || "#1D4ED8",
        })
        .returning();
      return NextResponse.json({ subject: createdSubject }, { status: 201 });
    }

    const parsed = createClassSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid class details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const slug = `${slugify(d.name)}-${Math.floor(100 + Math.random() * 900)}`;
    const [currentAy] = await db
      .select()
      .from(academicYears)
      .where(eq(academicYears.isCurrent, true))
      .limit(1);

    const [created] = await db
      .insert(classes)
      .values({
        name: d.name,
        slug,
        level: d.level,
        displayOrder: d.displayOrder,
        description: d.description || null,
        capacity: d.capacity,
        subjectsSummary: d.subjectsSummary || null,
        tuitionFeeMonthly: d.tuitionFeeMonthly.toFixed(2),
        tuitionFeeAnnual: d.tuitionFeeAnnual.toFixed(2),
        board: d.board,
        isActive: d.isActive,
        academicYearId: currentAy?.id || null,
      })
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "CLASS_CREATED",
      entityType: "class",
      entityId: created.id,
      details: { name: created.name },
    });

    return NextResponse.json({ class: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create class" }, { status: 500 });
  }
}
