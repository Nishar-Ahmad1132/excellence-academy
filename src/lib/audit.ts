import { db } from "@/db";
import { auditLogs, notifications, users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function recordAuditLog(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await db.insert(auditLogs).values({
      actorId: params.actorId ?? null,
      actorRole: params.actorRole ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      detailsJson: params.details ?? {},
      ipAddress: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

export async function createNotification(params: {
  userId: string;
  title: string;
  message: string;
  type?: "notice" | "attendance" | "fee" | "exam" | "assignment" | "video" | "enquiry" | "system";
  linkUrl?: string;
}) {
  try {
    await db.insert(notifications).values({
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "system",
      linkUrl: params.linkUrl,
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
  }
}

export async function notifyUsersByRole(
  role: "admin" | "teacher" | "student",
  payload: {
    title: string;
    message: string;
    type?: "notice" | "attendance" | "fee" | "exam" | "assignment" | "video" | "enquiry" | "system";
    linkUrl?: string;
  }
) {
  try {
    const targets = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, role));
    if (targets.length === 0) return;
    await db.insert(notifications).values(
      targets.map((u) => ({
        userId: u.id,
        title: payload.title,
        message: payload.message,
        type: payload.type ?? "system",
        linkUrl: payload.linkUrl,
      }))
    );
  } catch (err) {
    console.error("Failed to broadcast role notification:", err);
  }
}
