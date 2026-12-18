import fs from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import type { Pool } from "pg";

function loadLocalEnv() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

export async function resetDatabaseToClean() {
  // Must load .env.local BEFORE importing ./index so createDbInstance sees DATABASE_URL
  loadLocalEnv();

  const { ensureDatabaseReady, getRawClient } = await import("./index");
  const { bootstrapCleanDatabase } = await import("./bootstrap");

  await ensureDatabaseReady();

  const { client, isPglite } = getRawClient();

  const truncateSql = `
    TRUNCATE TABLE
      audit_logs,
      notifications,
      homework_submissions,
      assignments,
      exam_results,
      examinations,
      fee_receipts,
      fee_payments,
      student_fee_accounts,
      fee_structures,
      attendance,
      attendance_sessions,
      timetable,
      student_enrollments,
      students,
      parents_guardians,
      teacher_assignments,
      batches,
      teachers,
      class_subjects,
      subjects,
      classes,
      academic_years,
      notice_targets,
      notices,
      videos,
      video_categories,
      admission_enquiries,
      gallery,
      testimonials,
      website_settings,
      website_sections,
      password_reset_tokens,
      profiles,
      users
    RESTART IDENTITY CASCADE;
  `;

  if (isPglite) {
    await (client as PGlite).exec(truncateSql);
  } else {
    await (client as Pool).query(truncateSql);
  }

  await bootstrapCleanDatabase();

  if (isPglite) {
    await (client as PGlite).close();
  } else {
    await (client as Pool).end();
  }
}

if (typeof require !== "undefined" && require.main === module) {
  resetDatabaseToClean()
    .then(() => {
      console.log("All existing data removed. Clean Admin + CMS shell initialized.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Failed to reset database:", err instanceof Error ? err.message : err);
      process.exit(1);
    });
}
