import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { admissionEnquiries } from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";

export async function GET() {
  try {
    await requireAuth(["admin"]);
    const enquiries = await db
      .select()
      .from(admissionEnquiries)
      .orderBy(desc(admissionEnquiries.createdAt));
    return NextResponse.json({ enquiries });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load enquiries" }, { status: 500 });
  }
}
