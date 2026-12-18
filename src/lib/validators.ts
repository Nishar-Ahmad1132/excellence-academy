import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export const enquirySchema = z.object({
  studentName: z.string().trim().min(2, "Student name is required").max(120),
  parentName: z.string().trim().min(2, "Parent/guardian name is required").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,15}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
  interestedClass: z.string().trim().min(1, "Select class/standard"),
  message: z.string().trim().max(1000).optional().or(z.literal("")),
  source: z.enum(["website", "contact_form", "whatsapp", "walk_in"]).default("website"),
});

export const createStudentSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6).optional(),
  phone: z.string().trim().optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).default("Male"),
  address: z.string().trim().optional().or(z.literal("")),
  classId: z.string().uuid("Select a valid class"),
  batchId: z.string().uuid().optional().or(z.literal("")),
  rollNumber: z.string().trim().optional().or(z.literal("")),
  academicYearId: z.string().uuid().optional(),
  parentName: z.string().trim().min(2, "Parent name is required"),
  parentPhone: z.string().trim().min(10, "Parent phone is required"),
  emergencyContact: z.string().trim().optional().or(z.literal("")),
  admissionDate: z.string().optional(),
  totalFee: z.coerce.number().min(0).optional(),
  discountAmount: z.coerce.number().min(0).optional(),
  status: z.enum(["active", "inactive", "graduated", "transferred"]).default("active"),
});

export const createTeacherSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6).optional(),
  phone: z.string().trim().min(10, "Valid phone required"),
  designation: z.string().trim().min(2, "Designation is required"),
  qualification: z.string().trim().min(2, "Qualification is required"),
  experienceYears: z.coerce.number().int().min(0).max(60),
  subjectsText: z.string().trim().min(2, "Subjects taught are required"),
  bio: z.string().trim().optional().or(z.literal("")),
  joiningDate: z.string().optional(),
  salary: z.coerce.number().min(0).optional(),
  isPublic: z.boolean().default(true),
  status: z.enum(["active", "inactive"]).default("active"),
});

export const createClassSchema = z.object({
  name: z.string().trim().min(2),
  level: z.enum(["kg", "primary", "secondary", "higher_secondary"]),
  displayOrder: z.coerce.number().int().min(0).default(0),
  description: z.string().trim().optional().or(z.literal("")),
  capacity: z.coerce.number().int().min(1).max(500).default(40),
  subjectsSummary: z.string().trim().optional().or(z.literal("")),
  tuitionFeeMonthly: z.coerce.number().min(0).default(0),
  tuitionFeeAnnual: z.coerce.number().min(0).default(0),
  board: z.string().trim().default("Maharashtra State Board"),
  isActive: z.boolean().default(true),
});

export const createBatchSchema = z.object({
  batchCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  classId: z.string().uuid(),
  primaryTeacherId: z.string().uuid().optional().or(z.literal("")),
  subjectsText: z.string().trim().optional().or(z.literal("")),
  startDate: z.string().min(8),
  endDate: z.string().optional().or(z.literal("")),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM format"),
  daysOfWeek: z.array(z.string()).min(1, "Select at least one day"),
  maxCapacity: z.coerce.number().int().min(1).max(300).default(30),
  roomNumber: z.string().trim().min(1, "Room number is required"),
  status: z.enum(["active", "upcoming", "completed", "cancelled"]).default("active"),
});

export const markAttendanceSchema = z.object({
  batchId: z.string().uuid(),
  attendanceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  topic: z.string().trim().optional(),
  records: z
    .array(
      z.object({
        studentId: z.string().uuid(),
        status: z.enum(["present", "absent", "late", "excused"]),
        remarks: z.string().trim().optional(),
      })
    )
    .min(1),
});

export const recordPaymentSchema = z.object({
  studentId: z.string().uuid(),
  amount: z.coerce.number().positive("Amount must be greater than zero"),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.enum(["cash", "upi", "bank_transfer", "other"]),
  referenceNumber: z.string().trim().optional().or(z.literal("")),
  remarks: z.string().trim().optional().or(z.literal("")),
});

export const noticeSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5),
  category: z.enum(["admission", "batch", "exam", "ptm", "holiday", "fee", "general"]),
  priority: z.enum(["normal", "important", "urgent"]),
  attachmentUrl: z.string().trim().optional().or(z.literal("")),
  publishAt: z.string().optional(),
  expiryAt: z.string().optional().or(z.literal("")),
  status: z.enum(["published", "draft", "scheduled", "archived"]).default("published"),
  isPublic: z.boolean().default(true),
  showInTicker: z.boolean().default(false),
  targetRole: z.enum(["all", "student", "teacher", "public"]).default("all"),
  targetClassId: z.string().uuid().optional().or(z.literal("")),
  targetBatchId: z.string().uuid().optional().or(z.literal("")),
});

export const videoSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().optional().or(z.literal("")),
  thumbnailUrl: z.string().trim().optional().or(z.literal("")),
  videoUrl: z.string().trim().min(3, "Video URL or uploaded file is required"),
  videoSource: z.enum(["upload", "youtube", "vimeo", "external"]).default("external"),
  durationSeconds: z.coerce.number().int().min(0).default(0),
  subjectId: z.string().uuid().optional().or(z.literal("")),
  classId: z.string().uuid().optional().or(z.literal("")),
  teacherId: z.string().uuid().optional().or(z.literal("")),
  visibility: z.enum(["public", "students_only", "batch_only"]).default("public"),
  isPublished: z.boolean().default(true),
});
