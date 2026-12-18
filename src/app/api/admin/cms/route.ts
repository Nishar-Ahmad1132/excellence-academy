import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  gallery,
  testimonials,
  websiteSections,
  websiteSettings,
} from "@/db/schema";
import { AuthError, requireAuth } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    await requireAuth(["admin"]);
    const [settingsRow, sections, galleryItems, testimonialItems] = await Promise.all([
      db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, "site_config"))
        .limit(1),
      db.select().from(websiteSections).orderBy(asc(websiteSections.displayOrder)),
      db.select().from(gallery).orderBy(asc(gallery.displayOrder)),
      db.select().from(testimonials).orderBy(asc(testimonials.displayOrder)),
    ]);

    return NextResponse.json({
      settings: settingsRow[0] || null,
      sections,
      gallery: galleryItems,
      testimonials: testimonialItems,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Failed to load CMS data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(["admin"]);
    const body = await request.json();

    if (body.resource === "settings") {
      const mode = body.mode === "draft" ? "draft" : "publish";
      const payload = body.config || {};
      const [existing] = await db
        .select()
        .from(websiteSettings)
        .where(eq(websiteSettings.key, "site_config"))
        .limit(1);

      if (existing) {
        await db
          .update(websiteSettings)
          .set({
            draftJson: payload,
            ...(mode === "publish" ? { valueJson: payload, isPublished: true } : {}),
            updatedBy: session.userId,
            updatedAt: new Date(),
          })
          .where(eq(websiteSettings.id, existing.id));
      } else {
        await db.insert(websiteSettings).values({
          key: "site_config",
          valueJson: payload,
          draftJson: payload,
          isPublished: mode === "publish",
          updatedBy: session.userId,
        });
      }

      await recordAuditLog({
        actorId: session.userId,
        actorRole: session.role,
        action: mode === "publish" ? "CMS_SETTINGS_PUBLISHED" : "CMS_SETTINGS_DRAFT_SAVED",
        entityType: "website_settings",
        entityId: "site_config",
      });

      return NextResponse.json({ ok: true, mode });
    }

    if (body.resource === "sections") {
      const items: Array<{ id: string; displayOrder: number; isEnabled: boolean; title?: string }> =
        body.sections || [];
      for (const sec of items) {
        await db
          .update(websiteSections)
          .set({
            displayOrder: sec.displayOrder,
            isEnabled: sec.isEnabled,
            ...(sec.title ? { title: sec.title } : {}),
            updatedAt: new Date(),
          })
          .where(eq(websiteSections.id, sec.id));
      }

      await recordAuditLog({
        actorId: session.userId,
        actorRole: session.role,
        action: "CMS_SECTIONS_UPDATED",
        entityType: "website_sections",
      });

      return NextResponse.json({ ok: true });
    }

    if (body.resource === "gallery") {
      if (body.action === "delete" && body.id) {
        await db.delete(gallery).where(eq(gallery.id, body.id));
        return NextResponse.json({ ok: true });
      }
      const [created] = await db
        .insert(gallery)
        .values({
          title: String(body.title),
          description: body.description || null,
          category: body.category || "classroom",
          imageUrl: String(body.imageUrl),
          isPublished: body.isPublished ?? true,
          displayOrder: Number(body.displayOrder || 0),
          uploadedBy: session.userId,
        })
        .returning();
      return NextResponse.json({ item: created }, { status: 201 });
    }

    if (body.resource === "testimonial") {
      if (body.action === "delete" && body.id) {
        await db.delete(testimonials).where(eq(testimonials.id, body.id));
        return NextResponse.json({ ok: true });
      }
      const [created] = await db
        .insert(testimonials)
        .values({
          authorName: String(body.authorName),
          authorRole: body.authorRole || "Student",
          classOrBatch: body.classOrBatch || null,
          achievementBadge: body.achievementBadge || null,
          quote: String(body.quote),
          rating: Number(body.rating || 5),
          scoreHighlight: body.scoreHighlight || null,
          isPublished: body.isPublished ?? true,
        })
        .returning();
      return NextResponse.json({ item: created }, { status: 201 });
    }

    return NextResponse.json({ error: "Invalid CMS resource" }, { status: 400 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "CMS update failed" }, { status: 500 });
  }
}
