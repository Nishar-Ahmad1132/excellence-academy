import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { notices, noticeTargets } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { noticeSchema } from "@/lib/validators";
import { notifyUsersByRole, recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["admin", "teacher"]);
    const [allNotices, targets] = await Promise.all([
      db.select().from(notices).orderBy(desc(notices.createdAt)),
      db.select().from(noticeTargets),
    ]);

    const targetMap = new Map(targets.map((t) => [t.noticeId, t]));
    const enriched = allNotices.map((n) => ({
      ...n,
      target: targetMap.get(n.id) || null,
    }));

    return NextResponse.json({ notices: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load notices" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const body = await request.json();
    const parsed = noticeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid notice details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isTeacher = session.role === "teacher";

    const [created] = await db
      .insert(notices)
      .values({
        title: d.title,
        description: d.description,
        category: d.category,
        priority: d.priority,
        attachmentUrl: d.attachmentUrl || null,
        publishAt: d.publishAt ? new Date(d.publishAt) : new Date(),
        expiryAt: d.expiryAt ? new Date(d.expiryAt) : null,
        status: isTeacher ? "published" : d.status,
        isPublic: isTeacher ? false : d.isPublic,
        showInTicker: isTeacher ? false : d.showInTicker,
        createdBy: session.userId,
      })
      .returning();

    await db.insert(noticeTargets).values({
      noticeId: created.id,
      targetRole: isTeacher ? "student" : d.targetRole,
      classId: d.targetClassId || null,
      batchId: d.targetBatchId || null,
    });

    if (created.status === "published") {
      await notifyUsersByRole("student", {
        title: `New Notice: ${created.title}`,
        message: created.description.slice(0, 120),
        type: "notice",
        linkUrl: "/student",
      });
    }

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "NOTICE_CREATED",
      entityType: "notice",
      entityId: created.id,
      details: { title: created.title, priority: created.priority },
    });

    return NextResponse.json({ notice: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to create notice" }, { status: 500 });
  }
}
