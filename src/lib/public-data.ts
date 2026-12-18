import { and, asc, desc, eq, gt, isNull, lte, or } from "drizzle-orm";
import { db, ensureDatabaseReady } from "@/db";
import {
  classes,
  gallery,
  notices,
  subjects,
  teachers,
  testimonials,
  videos,
  websiteSections,
  websiteSettings,
} from "@/db/schema";

export interface SiteConfig {
  instituteName: string;
  tagline: string;
  directorName: string;
  directorTitle: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  board: string;
  classesOffered: string;
  subjectsList: string;
  academicYear: string;
  timings: string;
  admissionBadge: string;
  heroHeading: string;
  heroSubheading: string;
  heroDescription: string;
  aboutTitle: string;
  aboutDescription: string;
  seoTitle: string;
  seoDescription: string;
  footerDescription: string;
  mapEmbedQuery: string;
  socialLinks: {
    youtube?: string;
    instagram?: string;
    facebook?: string;
  };
}

export async function getPublicSiteData(previewDraft = false) {
  await ensureDatabaseReady();
  const now = new Date();

  const [settingRow] = await db
    .select()
    .from(websiteSettings)
    .where(eq(websiteSettings.key, "site_config"))
    .limit(1);

  const siteConfig = ((previewDraft
    ? settingRow?.draftJson
    : settingRow?.valueJson) || {}) as unknown as SiteConfig;

  const sections = await db
    .select()
    .from(websiteSections)
    .orderBy(asc(websiteSections.displayOrder));

  const activeNotices = await db
    .select()
    .from(notices)
    .where(
      and(
        eq(notices.isPublic, true),
        eq(notices.status, "published"),
        lte(notices.publishAt, now),
        or(isNull(notices.expiryAt), gt(notices.expiryAt, now))
      )
    )
    .orderBy(desc(notices.publishAt));

  const activeClasses = await db
    .select()
    .from(classes)
    .where(eq(classes.isActive, true))
    .orderBy(asc(classes.displayOrder));

  const activeSubjects = await db
    .select()
    .from(subjects)
    .where(eq(subjects.isActive, true));

  const publicTeachers = await db
    .select()
    .from(teachers)
    .where(and(eq(teachers.isPublic, true), eq(teachers.status, "active")))
    .orderBy(asc(teachers.employeeCode));

  // Strictly expose ONLY public, approved, published videos on the public website
  const publicVideosRaw = await db
    .select()
    .from(videos)
    .where(
      and(
        eq(videos.visibility, "public"),
        eq(videos.approvalStatus, "approved"),
        eq(videos.isPublished, true)
      )
    )
    .orderBy(desc(videos.createdAt));

  const classById = new Map(activeClasses.map((c) => [c.id, c.name]));
  const subjectById = new Map(activeSubjects.map((s) => [s.id, s.name]));
  const teacherById = new Map(publicTeachers.map((t) => [t.id, t.fullName]));

  const publicVideos = publicVideosRaw.map((v) => ({
    ...v,
    className: v.classId ? classById.get(v.classId) || "All Classes" : "All Classes",
    subjectName: v.subjectId ? subjectById.get(v.subjectId) || "General" : "General",
    teacherName: v.teacherId ? teacherById.get(v.teacherId) || "Excellence Faculty" : "Excellence Faculty",
  }));

  const galleryItems = await db
    .select()
    .from(gallery)
    .where(eq(gallery.isPublished, true))
    .orderBy(asc(gallery.displayOrder));

  const testimonialItems = await db
    .select()
    .from(testimonials)
    .where(eq(testimonials.isPublished, true))
    .orderBy(asc(testimonials.displayOrder));

  return {
    siteConfig,
    sections,
    notices: activeNotices,
    classes: activeClasses,
    subjects: activeSubjects,
    teachers: publicTeachers,
    videos: publicVideos,
    gallery: galleryItems,
    testimonials: testimonialItems,
  };
}
