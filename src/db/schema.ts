import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
  jsonb,
  date,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 30 }),
    passwordHash: text("password_hash").notNull(),
    role: varchar("role", { length: 20 }).notNull().default("student"), // admin | teacher | student
    status: varchar("status", { length: 20 }).notNull().default("active"), // active | inactive | suspended
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    index("users_role_idx").on(table.role),
  ]
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("password_reset_user_idx").on(table.userId)]
);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    avatarUrl: text("avatar_url"),
    gender: varchar("gender", { length: 20 }),
    dateOfBirth: date("date_of_birth"),
    address: text("address"),
    city: varchar("city", { length: 100 }).default("Titwala East"),
    state: varchar("state", { length: 100 }).default("Maharashtra"),
    pincode: varchar("pincode", { length: 20 }).default("421102"),
    bio: text("bio"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("profiles_user_idx").on(table.userId)]
);

export const academicYears = pgTable(
  "academic_years",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 30 }).notNull(), // e.g. 2026-27
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    isCurrent: boolean("is_current").default(false).notNull(),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | upcoming | archived
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("academic_years_name_idx").on(table.name)]
);

export const classes = pgTable(
  "classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 80 }).notNull(), // KG, 1st Standard ... 12th Standard
    slug: varchar("slug", { length: 80 }).notNull(),
    level: varchar("level", { length: 30 }).notNull(), // kg | primary | secondary | higher_secondary
    displayOrder: integer("display_order").default(0).notNull(),
    description: text("description"),
    capacity: integer("capacity").default(60).notNull(),
    subjectsSummary: text("subjects_summary"),
    tuitionFeeMonthly: numeric("tuition_fee_monthly", { precision: 10, scale: 2 }).default("0").notNull(),
    tuitionFeeAnnual: numeric("tuition_fee_annual", { precision: 10, scale: 2 }).default("0").notNull(),
    board: varchar("board", { length: 100 }).default("Maharashtra State Board").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    academicYearId: uuid("academic_year_id").references(() => academicYears.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("classes_slug_idx").on(table.slug),
    index("classes_level_idx").on(table.level),
  ]
);

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    code: varchar("code", { length: 30 }).notNull(),
    description: text("description"),
    category: varchar("category", { length: 50 }).default("core").notNull(),
    color: varchar("color", { length: 30 }).default("#1D4ED8").notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("subjects_code_idx").on(table.code)]
);

export const classSubjects = pgTable(
  "class_subjects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
  },
  (table) => [uniqueIndex("class_subjects_unique_idx").on(table.classId, table.subjectId)]
);

export const teachers = pgTable(
  "teachers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    employeeCode: varchar("employee_code", { length: 40 }).notNull(),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 255 }).notNull(),
    photoUrl: text("photo_url"),
    designation: varchar("designation", { length: 120 }).notNull(),
    qualification: varchar("qualification", { length: 150 }).notNull(),
    experienceYears: integer("experience_years").default(1).notNull(),
    subjectsText: text("subjects_text").notNull(),
    bio: text("bio"),
    joiningDate: date("joining_date").notNull(),
    salary: numeric("salary", { precision: 10, scale: 2 }).default("0"),
    isPublic: boolean("is_public").default(true).notNull(),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | inactive
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("teachers_user_idx").on(table.userId),
    uniqueIndex("teachers_code_idx").on(table.employeeCode),
  ]
);

export const batches = pgTable(
  "batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    batchCode: varchar("batch_code", { length: 40 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    academicYearId: uuid("academic_year_id").references(() => academicYears.id, {
      onDelete: "set null",
    }),
    primaryTeacherId: uuid("primary_teacher_id").references(() => teachers.id, {
      onDelete: "set null",
    }),
    subjectsText: text("subjects_text"),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    startTime: varchar("start_time", { length: 10 }).notNull(), // HH:mm
    endTime: varchar("end_time", { length: 10 }).notNull(), // HH:mm
    daysOfWeek: jsonb("days_of_week").$type<string[]>().default([]).notNull(),
    maxCapacity: integer("max_capacity").default(30).notNull(),
    roomNumber: varchar("room_number", { length: 40 }).notNull(),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | upcoming | completed | cancelled
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("batches_code_idx").on(table.batchCode),
    index("batches_class_idx").on(table.classId),
    index("batches_teacher_idx").on(table.primaryTeacherId),
  ]
);

export const teacherAssignments = pgTable(
  "teacher_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    isPrimary: boolean("is_primary").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("teacher_assignments_teacher_idx").on(table.teacherId),
    index("teacher_assignments_batch_idx").on(table.batchId),
  ]
);

export const parentsGuardians = pgTable("parents_guardians", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: varchar("full_name", { length: 150 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 255 }),
  relation: varchar("relation", { length: 50 }).default("Parent").notNull(),
  occupation: varchar("occupation", { length: 100 }),
  address: text("address"),
  emergencyContact: varchar("emergency_contact", { length: 30 }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const students = pgTable(
  "students",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentCode: varchar("student_code", { length: 40 }).notNull(),
    fullName: varchar("full_name", { length: 150 }).notNull(),
    dateOfBirth: date("date_of_birth"),
    gender: varchar("gender", { length: 20 }).default("Male"),
    phone: varchar("phone", { length: 30 }),
    email: varchar("email", { length: 255 }).notNull(),
    address: text("address"),
    photoUrl: text("photo_url"),
    classId: uuid("class_id").references(() => classes.id, { onDelete: "set null" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "set null" }),
    rollNumber: varchar("roll_number", { length: 30 }),
    academicYearId: uuid("academic_year_id").references(() => academicYears.id, {
      onDelete: "set null",
    }),
    parentId: uuid("parent_id").references(() => parentsGuardians.id, {
      onDelete: "set null",
    }),
    parentName: varchar("parent_name", { length: 150 }).notNull(),
    parentPhone: varchar("parent_phone", { length: 30 }).notNull(),
    emergencyContact: varchar("emergency_contact", { length: 30 }),
    admissionDate: date("admission_date").notNull(),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | inactive | graduated | transferred
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("students_user_idx").on(table.userId),
    uniqueIndex("students_code_idx").on(table.studentCode),
    index("students_class_idx").on(table.classId),
    index("students_batch_idx").on(table.batchId),
  ]
);

export const studentEnrollments = pgTable(
  "student_enrollments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "set null" }),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYears.id, { onDelete: "cascade" }),
    rollNumber: varchar("roll_number", { length: 30 }),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).defaultNow().notNull(),
    promotedFromId: uuid("promoted_from_id"),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | promoted | transferred | dropped
  },
  (table) => [index("student_enrollments_student_idx").on(table.studentId)]
);

export const attendanceSessions = pgTable(
  "attendance_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id, { onDelete: "cascade" }),
    sessionDate: date("session_date").notNull(),
    takenBy: uuid("taken_by").references(() => users.id, { onDelete: "set null" }),
    topic: varchar("topic", { length: 200 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("attendance_sessions_batch_date_idx").on(table.batchId, table.sessionDate),
  ]
);

export const attendance = pgTable(
  "attendance",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => attendanceSessions.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id, { onDelete: "cascade" }),
    attendanceDate: date("attendance_date").notNull(),
    status: varchar("status", { length: 20 }).notNull(), // present | absent | late | excused
    remarks: text("remarks"),
    markedBy: uuid("marked_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("attendance_student_batch_date_idx").on(
      table.studentId,
      table.batchId,
      table.attendanceDate
    ),
    index("attendance_date_idx").on(table.attendanceDate),
  ]
);

export const feeStructures = pgTable("fee_structures", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  classId: uuid("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  batchId: uuid("batch_id").references(() => batches.id, { onDelete: "set null" }),
  academicYearId: uuid("academic_year_id").references(() => academicYears.id, {
    onDelete: "set null",
  }),
  frequency: varchar("frequency", { length: 30 }).default("monthly").notNull(), // monthly | quarterly | installment | annual
  tuitionAmount: numeric("tuition_amount", { precision: 10, scale: 2 }).notNull(),
  admissionFee: numeric("admission_fee", { precision: 10, scale: 2 }).default("0").notNull(),
  examFee: numeric("exam_fee", { precision: 10, scale: 2 }).default("0").notNull(),
  otherCharges: numeric("other_charges", { precision: 10, scale: 2 }).default("0").notNull(),
  dueDayOfMonth: integer("due_day_of_month").default(10).notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const studentFeeAccounts = pgTable(
  "student_fee_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    academicYearId: uuid("academic_year_id").references(() => academicYears.id, {
      onDelete: "set null",
    }),
    feeStructureId: uuid("fee_structure_id").references(() => feeStructures.id, {
      onDelete: "set null",
    }),
    totalFee: numeric("total_fee", { precision: 10, scale: 2 }).default("0").notNull(),
    discountAmount: numeric("discount_amount", { precision: 10, scale: 2 }).default("0").notNull(),
    scholarshipAmount: numeric("scholarship_amount", { precision: 10, scale: 2 })
      .default("0")
      .notNull(),
    additionalCharges: numeric("additional_charges", { precision: 10, scale: 2 })
      .default("0")
      .notNull(),
    netPayable: numeric("net_payable", { precision: 10, scale: 2 }).default("0").notNull(),
    paidAmount: numeric("paid_amount", { precision: 10, scale: 2 }).default("0").notNull(),
    pendingAmount: numeric("pending_amount", { precision: 10, scale: 2 }).default("0").notNull(),
    nextDueDate: date("next_due_date"),
    status: varchar("status", { length: 20 }).default("pending").notNull(), // paid | partial | pending | overdue
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("student_fee_accounts_student_year_idx").on(
      table.studentId,
      table.academicYearId
    ),
  ]
);

export const feePayments = pgTable(
  "fee_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => studentFeeAccounts.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    paymentDate: date("payment_date").notNull(),
    paymentMethod: varchar("payment_method", { length: 30 }).notNull(), // cash | upi | bank_transfer | other
    referenceNumber: varchar("reference_number", { length: 100 }),
    status: varchar("status", { length: 20 }).default("completed").notNull(), // completed | pending | reversed
    recordedBy: uuid("recorded_by").references(() => users.id, { onDelete: "set null" }),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("fee_payments_student_idx").on(table.studentId),
    index("fee_payments_date_idx").on(table.paymentDate),
  ]
);

export const feeReceipts = pgTable(
  "fee_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => feePayments.id, { onDelete: "cascade" }),
    receiptNumber: varchar("receipt_number", { length: 50 }).notNull(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    amountPaid: numeric("amount_paid", { precision: 10, scale: 2 }).notNull(),
    balanceAfter: numeric("balance_after", { precision: 10, scale: 2 }).notNull(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).defaultNow().notNull(),
    issuedBy: uuid("issued_by").references(() => users.id, { onDelete: "set null" }),
    metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>().default({}),
  },
  (table) => [
    uniqueIndex("fee_receipts_payment_idx").on(table.paymentId),
    uniqueIndex("fee_receipts_number_idx").on(table.receiptNumber),
  ]
);

export const timetable = pgTable(
  "timetable",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => batches.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    teacherId: uuid("teacher_id")
      .notNull()
      .references(() => teachers.id, { onDelete: "cascade" }),
    dayOfWeek: varchar("day_of_week", { length: 20 }).notNull(), // Monday..Sunday
    startTime: varchar("start_time", { length: 10 }).notNull(),
    endTime: varchar("end_time", { length: 10 }).notNull(),
    roomNumber: varchar("room_number", { length: 40 }).notNull(),
    status: varchar("status", { length: 20 }).default("scheduled").notNull(), // scheduled | cancelled | rescheduled
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("timetable_batch_day_idx").on(table.batchId, table.dayOfWeek),
    index("timetable_teacher_day_idx").on(table.teacherId, table.dayOfWeek),
  ]
);

export const notices = pgTable(
  "notices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    category: varchar("category", { length: 40 }).default("general").notNull(), // admission | batch | exam | ptm | holiday | fee | general
    priority: varchar("priority", { length: 20 }).default("normal").notNull(), // normal | important | urgent
    attachmentUrl: text("attachment_url"),
    publishAt: timestamp("publish_at", { withTimezone: true }).defaultNow().notNull(),
    expiryAt: timestamp("expiry_at", { withTimezone: true }),
    status: varchar("status", { length: 20 }).default("published").notNull(), // published | draft | scheduled | archived
    isPublic: boolean("is_public").default(true).notNull(),
    showInTicker: boolean("show_in_ticker").default(false).notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notices_status_publish_idx").on(table.status, table.publishAt)]
);

export const noticeTargets = pgTable("notice_targets", {
  id: uuid("id").defaultRandom().primaryKey(),
  noticeId: uuid("notice_id")
    .notNull()
    .references(() => notices.id, { onDelete: "cascade" }),
  targetRole: varchar("target_role", { length: 20 }).default("all").notNull(), // all | student | teacher | public
  classId: uuid("class_id").references(() => classes.id, { onDelete: "cascade" }),
  batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
});

export const videoCategories = pgTable(
  "video_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull(),
    description: text("description"),
    displayOrder: integer("display_order").default(0).notNull(),
  },
  (table) => [uniqueIndex("video_categories_slug_idx").on(table.slug)]
);

export const videos = pgTable(
  "videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description"),
    thumbnailUrl: text("thumbnail_url"),
    videoUrl: text("video_url").notNull(),
    storagePath: text("storage_path"),
    videoSource: varchar("video_source", { length: 20 }).default("external").notNull(), // upload | youtube | vimeo | external
    durationSeconds: integer("duration_seconds").default(0),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    classId: uuid("class_id").references(() => classes.id, { onDelete: "set null" }),
    teacherId: uuid("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
    categoryId: uuid("category_id").references(() => videoCategories.id, {
      onDelete: "set null",
    }),
    visibility: varchar("visibility", { length: 30 }).default("public").notNull(), // public | students_only | batch_only
    approvalStatus: varchar("approval_status", { length: 20 }).default("approved").notNull(), // pending | approved | rejected
    isPublished: boolean("is_published").default(true).notNull(),
    viewsCount: integer("views_count").default(0).notNull(),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("videos_visibility_idx").on(table.visibility, table.isPublished, table.approvalStatus),
    index("videos_class_subject_idx").on(table.classId, table.subjectId),
  ]
);

export const assignments = pgTable(
  "assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    type: varchar("type", { length: 30 }).default("homework").notNull(), // homework | assignment | study_material
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "set null" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    teacherId: uuid("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
    attachmentUrl: text("attachment_url"),
    dueDate: date("due_date"),
    maxMarks: integer("max_marks").default(20),
    status: varchar("status", { length: 20 }).default("active").notNull(), // active | closed | draft
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("assignments_class_batch_idx").on(table.classId, table.batchId)]
);

export const homeworkSubmissions = pgTable(
  "homework_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    content: text("content"),
    attachmentUrl: text("attachment_url"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    marksObtained: numeric("marks_obtained", { precision: 6, scale: 2 }),
    feedback: text("feedback"),
    status: varchar("status", { length: 20 }).default("submitted").notNull(), // submitted | graded | late
  },
  (table) => [
    uniqueIndex("homework_submissions_unique_idx").on(table.assignmentId, table.studentId),
  ]
);

export const examinations = pgTable(
  "examinations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: varchar("title", { length: 200 }).notNull(),
    examType: varchar("exam_type", { length: 30 }).default("unit_test").notNull(), // unit_test | weekly_test | midterm | final | mock
    classId: uuid("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "set null" }),
    subjectId: uuid("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    examDate: date("exam_date").notNull(),
    startTime: varchar("start_time", { length: 10 }).default("10:00").notNull(),
    endTime: varchar("end_time", { length: 10 }).default("11:30").notNull(),
    maxMarks: integer("max_marks").default(100).notNull(),
    passingMarks: integer("passing_marks").default(35).notNull(),
    roomNumber: varchar("room_number", { length: 40 }),
    syllabus: text("syllabus"),
    status: varchar("status", { length: 30 }).default("scheduled").notNull(), // scheduled | completed | results_published | cancelled
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("examinations_class_date_idx").on(table.classId, table.examDate)]
);

export const examResults = pgTable(
  "exam_results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    examinationId: uuid("examination_id")
      .notNull()
      .references(() => examinations.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    marksObtained: numeric("marks_obtained", { precision: 6, scale: 2 }).notNull(),
    maxMarks: integer("max_marks").notNull(),
    percentage: numeric("percentage", { precision: 5, scale: 2 }).notNull(),
    grade: varchar("grade", { length: 10 }),
    remarks: text("remarks"),
    isAbsent: boolean("is_absent").default(false).notNull(),
    enteredBy: uuid("entered_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("exam_results_exam_student_idx").on(table.examinationId, table.studentId)]
);

export const admissionEnquiries = pgTable(
  "admission_enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    studentName: varchar("student_name", { length: 150 }).notNull(),
    parentName: varchar("parent_name", { length: 150 }).notNull(),
    phone: varchar("phone", { length: 30 }).notNull(),
    email: varchar("email", { length: 255 }),
    interestedClass: varchar("interested_class", { length: 80 }).notNull(),
    message: text("message"),
    source: varchar("source", { length: 30 }).default("website").notNull(), // website | contact_form | whatsapp | walk_in
    status: varchar("status", { length: 30 }).default("new").notNull(), // new | contacted | interested | admission_completed | rejected
    internalNotes: text("internal_notes"),
    followUpDate: date("follow_up_date"),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("admission_enquiries_status_idx").on(table.status)]
);

export const gallery = pgTable("gallery", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: varchar("title", { length: 150 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 40 }).default("classroom").notNull(), // classroom | achievements | events | celebrations | academic
  imageUrl: text("image_url").notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const testimonials = pgTable("testimonials", {
  id: uuid("id").defaultRandom().primaryKey(),
  authorName: varchar("author_name", { length: 150 }).notNull(),
  authorRole: varchar("author_role", { length: 50 }).default("Student").notNull(), // Student | Parent | Alumni
  classOrBatch: varchar("class_or_batch", { length: 100 }),
  achievementBadge: varchar("achievement_badge", { length: 100 }),
  quote: text("quote").notNull(),
  rating: integer("rating").default(5).notNull(),
  photoUrl: text("photo_url"),
  scoreHighlight: varchar("score_highlight", { length: 60 }),
  isPublished: boolean("is_published").default(true).notNull(),
  displayOrder: integer("display_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const websiteSettings = pgTable(
  "website_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    key: varchar("key", { length: 100 }).notNull(),
    valueJson: jsonb("value_json").$type<Record<string, unknown>>().default({}).notNull(),
    draftJson: jsonb("draft_json").$type<Record<string, unknown>>().default({}).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("website_settings_key_idx").on(table.key)]
);

export const websiteSections = pgTable(
  "website_sections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sectionKey: varchar("section_key", { length: 80 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    subtitle: text("subtitle"),
    contentJson: jsonb("content_json").$type<Record<string, unknown>>().default({}).notNull(),
    draftJson: jsonb("draft_json").$type<Record<string, unknown>>().default({}).notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    isEnabled: boolean("is_enabled").default(true).notNull(),
    isPublished: boolean("is_published").default(true).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("website_sections_key_idx").on(table.sectionKey)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    message: text("message").notNull(),
    type: varchar("type", { length: 30 }).default("system").notNull(), // notice | attendance | fee | exam | assignment | video | enquiry | system
    linkUrl: varchar("link_url", { length: 255 }),
    isRead: boolean("is_read").default(false).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notifications_user_read_idx").on(table.userId, table.isRead)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorRole: varchar("actor_role", { length: 20 }),
    action: varchar("action", { length: 120 }).notNull(),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 100 }),
    detailsJson: jsonb("details_json").$type<Record<string, unknown>>().default({}),
    ipAddress: varchar("ip_address", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("audit_logs_actor_idx").on(table.actorId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
  ]
);
