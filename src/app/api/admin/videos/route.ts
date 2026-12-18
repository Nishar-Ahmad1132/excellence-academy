import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { classes, subjects, teachers, videos } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { videoSchema } from "@/lib/validators";
import { notifyUsersByRole, recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const [allVideos, allClasses, allSubjects, allTeachers] = await Promise.all([
      db.select().from(videos).orderBy(desc(videos.createdAt)),
      db.select().from(classes),
      db.select().from(subjects),
      db.select().from(teachers),
    ]);

    const cMap = new Map(allClasses.map((c) => [c.id, c.name]));
    const sMap = new Map(allSubjects.map((s) => [s.id, s.name]));
    const tMap = new Map(allTeachers.map((t) => [t.id, t.fullName]));

    const visible =
      session.role === "admin"
        ? allVideos
        : allVideos.filter(
            (v) => v.uploadedBy === session.userId || v.teacherId === session.teacherId
          );

    const enriched = visible.map((v) => ({
      ...v,
      className: v.classId ? cMap.get(v.classId) || "All" : "All",
      subjectName: v.subjectId ? sMap.get(v.subjectId) || "General" : "General",
      teacherName: v.teacherId ? tMap.get(v.teacherId) || "Faculty" : "Faculty",
    }));

    return NextResponse.json({ videos: enriched });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load videos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin", "teacher"]);
    const body = await request.json();
    const parsed = videoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid video data" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const isAdmin = session.role === "admin";

    const [created] = await db
      .insert(videos)
      .values({
        title: d.title,
        description: d.description || null,
        thumbnailUrl: d.thumbnailUrl || "/images/video-math.svg",
        videoUrl: d.videoUrl,
        videoSource: d.videoSource,
        durationSeconds: d.durationSeconds,
        subjectId: d.subjectId || null,
        classId: d.classId || null,
        teacherId: d.teacherId || session.teacherId || null,
        visibility: d.visibility,
        approvalStatus: isAdmin ? "approved" : "pending",
        isPublished: isAdmin ? d.isPublished : false,
        uploadedBy: session.userId,
        approvedBy: isAdmin ? session.userId : null,
      })
      .returning();

    if (!isAdmin) {
      await notifyUsersByRole("admin", {
        title: "New Video Pending Approval",
        message: `${session.fullName} uploaded "${created.title}" for review.`,
        type: "video",
        linkUrl: "/admin/videos",
      });
    } else if (created.isPublished) {
      await notifyUsersByRole("student", {
        title: "New Study Video Published",
        message: `"${created.title}" is now available in your Learning Hub.`,
        type: "video",
        linkUrl: "/student/learning",
      });
    }

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "VIDEO_UPLOADED",
      entityType: "video",
      entityId: created.id,
      details: { title: created.title, approvalStatus: created.approvalStatus },
    });

    return NextResponse.json({ video: created }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to save video" }, { status: 500 });
  }
}
