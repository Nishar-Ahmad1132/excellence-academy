import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admissionEnquiries } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    const body = await request.json();

    const [existing] = await db
      .select()
      .from(admissionEnquiries)
      .where(eq(admissionEnquiries.id, id))
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 });
    }

    const [updated] = await db
      .update(admissionEnquiries)
      .set({
        status: body.status ?? existing.status,
        internalNotes: body.internalNotes ?? existing.internalNotes,
        followUpDate: body.followUpDate === "" ? null : body.followUpDate ?? existing.followUpDate,
        assignedTo: session.userId,
        updatedAt: new Date(),
      })
      .where(eq(admissionEnquiries.id, id))
      .returning();

    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "ENQUIRY_UPDATED",
      entityType: "admission_enquiry",
      entityId: id,
      details: { status: updated.status },
    });

    return NextResponse.json({ enquiry: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to update enquiry" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(["admin"]);
    const { id } = await context.params;
    await db.delete(admissionEnquiries).where(eq(admissionEnquiries.id, id));
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "ENQUIRY_DELETED",
      entityType: "admission_enquiry",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to delete enquiry" }, { status: 500 });
  }
}
