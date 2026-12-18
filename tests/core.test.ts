import { describe, it, expect } from "vitest";
import { ensureDatabaseReady, db } from "@/db";
import { seedDatabase } from "@/db/seed";
import {
  users,
  students,
  teachers,
  classes,
  batches,
  attendance,
  studentFeeAccounts,
} from "@/db/schema";
import {
  signSessionToken,
  verifySessionToken,
  hashPassword,
  verifyPassword,
  checkRateLimit,
} from "@/lib/auth";
import { getPublicSiteData } from "@/lib/public-data";
import { computeGrade } from "@/lib/utils";
import { eq } from "drizzle-orm";

describe("Excellence Academy Core Architecture", () => {
  it("initializes clean PostgreSQL schema with only the admin account and CMS defaults", async () => {
    await ensureDatabaseReady();

    const [allUsers, allStudents, allTeachers, allClasses, allBatches] = await Promise.all([
      db.select().from(users),
      db.select().from(students),
      db.select().from(teachers),
      db.select().from(classes),
      db.select().from(batches),
    ]);

    expect(allUsers.length).toBe(1);
    expect(allUsers[0].email).toBe("admin@excellenceacademy.in");
    expect(allUsers[0].role).toBe("admin");
    expect(allStudents.length).toBe(0);
    expect(allTeachers.length).toBe(0);
    expect(allClasses.length).toBe(0);
    expect(allBatches.length).toBe(0);
  }, 15000);

  it("supports optional demo seeding and verifies schema relations", async () => {
    // Clear bootstrap admin so seedDatabase populates full relational test dataset
    await db.delete(users);
    await seedDatabase();

    const [allUsers, allStudents, allTeachers, allClasses, allBatches, allAttendance] =
      await Promise.all([
        db.select().from(users),
        db.select().from(students),
        db.select().from(teachers),
        db.select().from(classes),
        db.select().from(batches),
        db.select().from(attendance),
      ]);

    expect(allUsers.length).toBeGreaterThanOrEqual(15);
    expect(allStudents.length).toBeGreaterThanOrEqual(10);
    expect(allTeachers.length).toBeGreaterThanOrEqual(4);
    expect(allClasses.length).toBeGreaterThanOrEqual(9);
    expect(allBatches.length).toBeGreaterThanOrEqual(6);
    expect(allAttendance.length).toBeGreaterThan(0);

    const [admin] = await db
      .select()
      .from(users)
      .where(eq(users.email, "admin@excellenceacademy.in"))
      .limit(1);
    expect(admin).toBeDefined();
    expect(await verifyPassword("Admin@123", admin.passwordHash)).toBe(true);
  }, 15000);

  it("enforces JWT session signing, verification, password hashing, and rate limiting", async () => {
    const hash = await hashPassword("SecurePass123");
    expect(await verifyPassword("SecurePass123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);

    const token = await signSessionToken({
      userId: "11111111-1111-1111-1111-111111111111",
      email: "teacher@excellenceacademy.in",
      role: "teacher",
      fullName: "Istekhar Ahmad",
    });

    const decoded = await verifySessionToken(token);
    expect(decoded?.role).toBe("teacher");
    expect(decoded?.email).toBe("teacher@excellenceacademy.in");
    expect(await verifySessionToken("tampered.token.value")).toBeNull();

    for (let i = 0; i < 3; i++) {
      expect(checkRateLimit("unit-test-key", 3, 60_000)).toBe(true);
    }
    expect(checkRateLimit("unit-test-key", 3, 60_000)).toBe(false);
  });

  it("filters expired notices and restricts private/pending videos from public website data", async () => {
    await ensureDatabaseReady();
    const publicData = await getPublicSiteData(false);

    expect(publicData.siteConfig.instituteName).toBe("Excellence Academy");
    expect(publicData.siteConfig.phone).toBe("9987375086");

    const hasExpiredNotice = publicData.notices.some((n) =>
      n.title.includes("Archived Monsoon Holiday Circular")
    );
    expect(hasExpiredNotice).toBe(false);

    const hasRestrictedVideo = publicData.videos.some(
      (v) => v.visibility !== "public" || v.approvalStatus !== "approved" || !v.isPublished
    );
    expect(hasRestrictedVideo).toBe(false);
  });

  it("verifies fee account consistency and grade calculation", async () => {
    await ensureDatabaseReady();
    const accounts = await db.select().from(studentFeeAccounts);
    expect(accounts.length).toBeGreaterThan(0);

    for (const acc of accounts) {
      const net = Number(acc.netPayable);
      const paid = Number(acc.paidAmount);
      const pending = Number(acc.pendingAmount);
      expect(Math.max(0, net - paid)).toBeCloseTo(pending, 1);
    }

    expect(computeGrade(95)).toBe("A+");
    expect(computeGrade(82)).toBe("A");
    expect(computeGrade(65)).toBe("B");
    expect(computeGrade(28)).toBe("F");
  });
});
