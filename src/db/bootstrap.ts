import bcrypt from "bcryptjs";
import { db } from "./index";
import * as schema from "./schema";

export async function bootstrapCleanDatabase(): Promise<void> {
  const existingUsers = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existingUsers.length === 0) {
    const adminPass = await bcrypt.hash("Admin@123", 10);
    const [adminUser] = await db
      .insert(schema.users)
      .values({
        email: "admin@excellenceacademy.in",
        phone: "9987375086",
        passwordHash: adminPass,
        role: "admin",
        status: "active",
      })
      .returning();

    await db.insert(schema.profiles).values({
      userId: adminUser.id,
      fullName: "Istekhar Ahmad",
      gender: "Male",
      address: "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East - 421102",
      bio: "Founder & Director at Excellence Academy.",
    });
  }

  const existingSettings = await db
    .select({ id: schema.websiteSettings.id })
    .from(schema.websiteSettings)
    .limit(1);

  if (existingSettings.length === 0) {
    const defaultSiteConfig = {
      instituteName: "Excellence Academy",
      tagline: "The Path to Success",
      directorName: "Istekhar Ahmad",
      directorTitle: "Director & Teacher",
      phone: "9987375086",
      whatsappNumber: "919987375086",
      email: "admissions@excellenceacademy.in",
      address:
        "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East – 421102, Maharashtra, India.",
      board: "Maharashtra State Board",
      classesOffered: "KG to 12th Standard",
      subjectsList: "All Subjects, English, Hindi, Mathematics, Science",
      academicYear: "2027–28",
      timings: "Mon – Sat: 7:00 AM – 8:30 PM | Sunday: Special Doubt & Test Sessions",
      admissionBadge: "Admission Open 2027–28",
      heroHeading: "Dream Big... Achieve Bigger!",
      heroSubheading: "Welcome to Excellence Academy",
      heroDescription:
        "Quality Education, Better Tomorrow. Building Strong Foundations and Brighter Futures for KG to 12th Standard Maharashtra State Board students in Titwala East.",
      aboutTitle: "Nurturing Academic Excellence in Titwala East",
      aboutDescription:
        "Led by Director & Senior Educator Istekhar Ahmad, Excellence Academy combines structured Maharashtra State Board coaching, regular unit test series, dedicated doubt-solving clinics, and individual student progress tracking.",
      seoTitle:
        "Excellence Academy – The Path to Success | Coaching Classes KG to 12th Titwala East",
      seoDescription:
        "Premier Maharashtra State Board coaching institute in Titwala East for KG to 12th Standard.",
      footerDescription:
        "Empowering students from KG to 12th Standard with expert teaching, disciplined test series, and individual progress tracking.",
      mapEmbedQuery: "Titwala East, Thane, Maharashtra 421102",
      socialLinks: {
        youtube: "https://youtube.com",
        instagram: "https://instagram.com",
        facebook: "https://facebook.com",
      },
    };

    await db.insert(schema.websiteSettings).values({
      key: "site_config",
      valueJson: defaultSiteConfig,
      draftJson: defaultSiteConfig,
      isPublished: true,
    });
  }

  const existingSections = await db
    .select({ id: schema.websiteSections.id })
    .from(schema.websiteSections)
    .limit(1);

  if (existingSections.length === 0) {
    const sections = [
      { sectionKey: "hero", title: "Hero Banner", subtitle: "Dream Big... Achieve Bigger!", displayOrder: 1, isEnabled: true },
      { sectionKey: "notifications", title: "Important Notifications", subtitle: "Latest academy announcements & circulars", displayOrder: 2, isEnabled: true },
      { sectionKey: "general_info", title: "Academy Information", subtitle: "Admissions, timings, curriculum & board details", displayOrder: 3, isEnabled: true },
      { sectionKey: "courses", title: "Courses & Classes (KG to 12th)", subtitle: "Structured Maharashtra State Board programs", displayOrder: 4, isEnabled: true },
      { sectionKey: "why_choose_us", title: "Why Choose Excellence Academy", subtitle: "Our six pillars of student success", displayOrder: 5, isEnabled: true },
      { sectionKey: "teachers", title: "Meet Our Expert Teachers", subtitle: "Dedicated mentors committed to your growth", displayOrder: 6, isEnabled: true },
      { sectionKey: "videos", title: "Video Learning Hub", subtitle: "Watch free concept lessons by our faculty", displayOrder: 7, isEnabled: true },
      { sectionKey: "gallery", title: "Campus & Achievement Gallery", subtitle: "Moments from classrooms, tests & celebrations", displayOrder: 8, isEnabled: true },
      { sectionKey: "testimonials", title: "Student Testimonials & Results", subtitle: "Trusted by parents and toppers across Titwala", displayOrder: 9, isEnabled: true },
      { sectionKey: "contact", title: "Contact & Admission Enquiry", subtitle: "Visit us in Titwala East or book a counselling call", displayOrder: 10, isEnabled: true },
    ];

    await db.insert(schema.websiteSections).values(
      sections.map((sec) => ({
        ...sec,
        contentJson: { title: sec.title, subtitle: sec.subtitle },
        draftJson: { title: sec.title, subtitle: sec.subtitle },
        isPublished: true,
      }))
    );
  }
}
