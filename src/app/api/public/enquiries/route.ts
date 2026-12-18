import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabaseReady } from "@/db";
import { admissionEnquiries } from "@/db/schema";
import { enquirySchema } from "@/lib/validators";
import { checkRateLimit } from "@/lib/auth";
import { notifyUsersByRole, recordAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    await ensureDatabaseReady();
    const ip = request.headers.get("x-forwarded-for") || "local";
    if (!checkRateLimit(`enquiry:${ip}`, 10, 60_000)) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid enquiry details" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(admissionEnquiries)
      .values({
        studentName: parsed.data.studentName,
        parentName: parsed.data.parentName,
        phone: parsed.data.phone,
        email: parsed.data.email || null,
        interestedClass: parsed.data.interestedClass,
        message: parsed.data.message || null,
        source: parsed.data.source,
        status: "new",
      })
      .returning();

    await notifyUsersByRole("admin", {
      title: "New Admission Enquiry",
      message: `${created.studentName} (${created.interestedClass}) • Phone: ${created.phone}`,
      type: "enquiry",
      linkUrl: "/admin/enquiries",
    });

    await recordAuditLog({
      actorRole: "public",
      action: "ENQUIRY_SUBMITTED",
      entityType: "admission_enquiry",
      entityId: created.id,
      ipAddress: ip,
    });

    return NextResponse.json(
      {
        id: created.id,
        message:
          "Thank you! Your admission enquiry has been submitted. Istekhar Ahmad Sir's team will contact you shortly.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Enquiry submission error:", error);
    return NextResponse.json({ error: "Failed to submit enquiry" }, { status: 500 });
  }
}
