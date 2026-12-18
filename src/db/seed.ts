import bcrypt from "bcryptjs";
import { db } from "./index";
import * as schema from "./schema";

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function isoDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase(): Promise<void> {
  const existing = await db.select({ id: schema.users.id }).from(schema.users).limit(1);
  if (existing.length > 0) return;

  const adminPass = await bcrypt.hash("Admin@123", 10);
  const teacherPass = await bcrypt.hash("Teacher@123", 10);
  const studentPass = await bcrypt.hash("Student@123", 10);

  // 1. Academic Years
  const [ayCurrent] = await db
    .insert(schema.academicYears)
    .values([
      {
        name: "2026-27",
        startDate: "2026-06-01",
        endDate: "2027-04-30",
        isCurrent: true,
        status: "active",
      },
      {
        name: "2027-28",
        startDate: "2027-06-01",
        endDate: "2028-04-30",
        isCurrent: false,
        status: "upcoming",
      },
    ])
    .returning();

  // 2. Subjects
  const insertedSubjects = await db
    .insert(schema.subjects)
    .values([
      {
        name: "All Subjects",
        code: "ALL",
        description: "Comprehensive Maharashtra State Board curriculum across core subjects.",
        category: "foundation",
        color: "#0F295C",
      },
      {
        name: "English",
        code: "ENG",
        description: "Grammar, comprehension, essay writing, literature & spoken fluency.",
        category: "language",
        color: "#1D4ED8",
      },
      {
        name: "Hindi",
        code: "HIN",
        description: "Hindi Vyakaran, prose, poetry, and board exam writing mastery.",
        category: "language",
        color: "#DC2626",
      },
      {
        name: "Mathematics",
        code: "MATH",
        description: "Algebra, Geometry, Trigonometry, Calculus & Mental Math problem solving.",
        category: "stem",
        color: "#15803D",
      },
      {
        name: "Science",
        code: "SCI",
        description: "Physics, Chemistry & Biology with concept clarity and practical focus.",
        category: "stem",
        color: "#7C3AED",
      },
      {
        name: "Social Studies",
        code: "SST",
        description: "History, Civics & Geography structured for Maharashtra Board scoring.",
        category: "humanities",
        color: "#D97706",
      },
    ])
    .returning();

  const subjectMap = new Map(insertedSubjects.map((s) => [s.code, s]));

  // 3. Classes (KG to 12th Standard)
  const classSeedData = [
    {
      name: "KG",
      slug: "kg",
      level: "kg",
      displayOrder: 0,
      description: "Playful early childhood foundation in phonics, numbers, handwriting, and curiosity.",
      capacity: 30,
      subjectsSummary: "All Subjects (English, Numbers, Rhymes, Activity)",
      tuitionFeeMonthly: "800.00",
      tuitionFeeAnnual: "8500.00",
    },
    {
      name: "1st Standard",
      slug: "1st-standard",
      level: "primary",
      displayOrder: 1,
      description: "Strong reading, basic arithmetic, Hindi & English foundation.",
      capacity: 35,
      subjectsSummary: "All Subjects, English, Hindi, Mathematics, EVS",
      tuitionFeeMonthly: "1000.00",
      tuitionFeeAnnual: "11000.00",
    },
    {
      name: "4th Standard",
      slug: "4th-standard",
      level: "primary",
      displayOrder: 4,
      description: "Upper primary concept strengthening with weekly practice tests.",
      capacity: 35,
      subjectsSummary: "All Subjects, English, Hindi, Mathematics, Science",
      tuitionFeeMonthly: "1200.00",
      tuitionFeeAnnual: "13000.00",
    },
    {
      name: "7th Standard",
      slug: "7th-standard",
      level: "secondary",
      displayOrder: 7,
      description: "Middle school analytical readiness for Maths, Science & Languages.",
      capacity: 40,
      subjectsSummary: "English, Hindi, Mathematics, Science, Social Studies",
      tuitionFeeMonthly: "1500.00",
      tuitionFeeAnnual: "16500.00",
    },
    {
      name: "8th Standard",
      slug: "8th-standard",
      level: "secondary",
      displayOrder: 8,
      description: "Pre-SSC structured foundation with regular test series and doubt clearing.",
      capacity: 40,
      subjectsSummary: "English, Hindi, Mathematics, Science, Social Studies",
      tuitionFeeMonthly: "1700.00",
      tuitionFeeAnnual: "18500.00",
    },
    {
      name: "9th Standard",
      slug: "9th-standard",
      level: "secondary",
      displayOrder: 9,
      description: "Board-pattern preparation in Algebra, Geometry, Science & Languages.",
      capacity: 45,
      subjectsSummary: "English, Hindi, Mathematics, Science, Social Studies",
      tuitionFeeMonthly: "2000.00",
      tuitionFeeAnnual: "22000.00",
    },
    {
      name: "10th Standard (SSC)",
      slug: "10th-standard",
      level: "secondary",
      displayOrder: 10,
      description: "Flagship Maharashtra SSC Board program with full-length prelims & personal mentoring.",
      capacity: 45,
      subjectsSummary: "All Subjects • Special Focus: English, Hindi, Maths, Science",
      tuitionFeeMonthly: "2400.00",
      tuitionFeeAnnual: "26000.00",
    },
    {
      name: "11th Standard",
      slug: "11th-standard",
      level: "higher_secondary",
      displayOrder: 11,
      description: "Higher Secondary concept mastery with competitive problem-solving focus.",
      capacity: 40,
      subjectsSummary: "English, Mathematics, Science (Physics, Chemistry, Biology)",
      tuitionFeeMonthly: "2800.00",
      tuitionFeeAnnual: "30000.00",
    },
    {
      name: "12th Standard (HSC)",
      slug: "12th-standard",
      level: "higher_secondary",
      displayOrder: 12,
      description: "Intensive HSC Board preparation with mock exams, paper analysis & doubt sessions.",
      capacity: 40,
      subjectsSummary: "English, Mathematics, Physics, Chemistry, Biology",
      tuitionFeeMonthly: "3200.00",
      tuitionFeeAnnual: "34000.00",
    },
  ];

  const insertedClasses = await db
    .insert(schema.classes)
    .values(
      classSeedData.map((c) => ({
        ...c,
        academicYearId: ayCurrent.id,
        board: "Maharashtra State Board",
        isActive: true,
      }))
    )
    .returning();

  const classMap = new Map(insertedClasses.map((c) => [c.slug, c]));

  // Map subjects to classes
  for (const cls of insertedClasses) {
    const codes =
      cls.level === "kg" || cls.level === "primary"
        ? ["ALL", "ENG", "HIN", "MATH", "SCI"]
        : cls.level === "secondary"
        ? ["ENG", "HIN", "MATH", "SCI", "SST"]
        : ["ENG", "MATH", "SCI"];
    await db.insert(schema.classSubjects).values(
      codes
        .map((code) => subjectMap.get(code))
        .filter(Boolean)
        .map((subj) => ({
          classId: cls.id,
          subjectId: subj!.id,
        }))
    );
  }

  // 4. Users (Admin + Teachers + Students)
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
    bio: "Founder, Director & Lead Educator at Excellence Academy, dedicated to quality education in Titwala East.",
  });

  const teacherConfigs = [
    {
      email: "istekhar@excellenceacademy.in",
      phone: "9987375086",
      code: "EA-TCH-001",
      fullName: "Istekhar Ahmad",
      designation: "Director & Senior Educator",
      qualification: "M.Sc., B.Ed.",
      experienceYears: 12,
      subjectsText: "Mathematics, Science & All Subjects",
      bio: "Founder & Director of Excellence Academy with over 12 years of mentoring Maharashtra State Board toppers through concept-first teaching and personal attention.",
      joiningDate: "2016-06-01",
      salary: "55000.00",
    },
    {
      email: "priya.sharma@excellenceacademy.in",
      phone: "9820112233",
      code: "EA-TCH-002",
      fullName: "Prof. Priya Sharma",
      designation: "Senior English & Social Studies Teacher",
      qualification: "M.A. (English), B.Ed.",
      experienceYears: 8,
      subjectsText: "English, Social Studies",
      bio: "Specializes in English grammar, board answer presentation, and interactive reading comprehension for primary and secondary students.",
      joiningDate: "2019-06-15",
      salary: "36000.00",
    },
    {
      email: "rajesh.verma@excellenceacademy.in",
      phone: "9820445566",
      code: "EA-TCH-003",
      fullName: "Prof. Rajesh Verma",
      designation: "Science & Higher Secondary Faculty",
      qualification: "M.Sc. (Physics), B.Ed.",
      experienceYears: 9,
      subjectsText: "Science, Mathematics",
      bio: "Passionate Science & Physics educator focused on numerical mastery, regular unit tests, and practical conceptual clarity for 8th to 12th standard.",
      joiningDate: "2018-07-01",
      salary: "40000.00",
    },
    {
      email: "sunita.patil@excellenceacademy.in",
      phone: "9820778899",
      code: "EA-TCH-004",
      fullName: "Mrs. Sunita Patil",
      designation: "Hindi & Primary Foundation Lead",
      qualification: "M.A. (Hindi), D.Ed.",
      experienceYears: 7,
      subjectsText: "Hindi, All Subjects (KG – 4th)",
      bio: "Nurtures early learners from KG to 4th standard and guides secondary students in Hindi Vyakaran and expressive writing.",
      joiningDate: "2020-06-10",
      salary: "32000.00",
    },
  ];

  const insertedTeachers: (typeof schema.teachers.$inferSelect)[] = [];
  for (const t of teacherConfigs) {
    const [tUser] = await db
      .insert(schema.users)
      .values({
        email: t.email,
        phone: t.phone,
        passwordHash: teacherPass,
        role: "teacher",
        status: "active",
      })
      .returning();

    await db.insert(schema.profiles).values({
      userId: tUser.id,
      fullName: t.fullName,
      address: "Titwala East, Thane - 421102",
      bio: t.bio,
    });

    const [teacher] = await db
      .insert(schema.teachers)
      .values({
        userId: tUser.id,
        employeeCode: t.code,
        fullName: t.fullName,
        phone: t.phone,
        email: t.email,
        designation: t.designation,
        qualification: t.qualification,
        experienceYears: t.experienceYears,
        subjectsText: t.subjectsText,
        bio: t.bio,
        joiningDate: t.joiningDate,
        salary: t.salary,
        isPublic: true,
        status: "active",
      })
      .returning();
    insertedTeachers.push(teacher);
  }

  const [istekharTeacher, priyaTeacher, rajeshTeacher, sunitaTeacher] = insertedTeachers;

  // 5. Batches
  const batchConfigs = [
    {
      batchCode: "EA-KG-M1",
      name: "KG Little Stars Morning",
      classId: classMap.get("kg")!.id,
      primaryTeacherId: sunitaTeacher.id,
      subjectsText: "All Subjects, Phonics, Numbers",
      startDate: "2026-06-15",
      startTime: "09:00",
      endTime: "11:00",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      maxCapacity: 25,
      roomNumber: "Room 101",
      status: "active",
    },
    {
      batchCode: "EA-PRI-A1",
      name: "Primary Foundation (1st–4th)",
      classId: classMap.get("4th-standard")!.id,
      primaryTeacherId: sunitaTeacher.id,
      subjectsText: "All Subjects, English, Hindi, Mathematics",
      startDate: "2026-06-15",
      startTime: "15:00",
      endTime: "17:00",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      maxCapacity: 30,
      roomNumber: "Room 102",
      status: "active",
    },
    {
      batchCode: "EA-MID-A1",
      name: "Middle School Achievers (7th–8th)",
      classId: classMap.get("8th-standard")!.id,
      primaryTeacherId: priyaTeacher.id,
      subjectsText: "English, Hindi, Mathematics, Science",
      startDate: "2026-06-15",
      startTime: "16:00",
      endTime: "18:00",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      maxCapacity: 35,
      roomNumber: "Room 103",
      status: "active",
    },
    {
      batchCode: "EA-9TH-B1",
      name: "9th Foundation Champions",
      classId: classMap.get("9th-standard")!.id,
      primaryTeacherId: rajeshTeacher.id,
      subjectsText: "Mathematics, Science, English, Hindi",
      startDate: "2026-06-15",
      startTime: "17:15",
      endTime: "19:15",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      maxCapacity: 35,
      roomNumber: "Room 201",
      status: "active",
    },
    {
      batchCode: "EA-SSC-A1",
      name: "10th SSC Toppers Batch A",
      classId: classMap.get("10th-standard")!.id,
      primaryTeacherId: istekharTeacher.id,
      subjectsText: "Mathematics, Science, English, Hindi",
      startDate: "2026-06-10",
      startTime: "07:00",
      endTime: "09:00",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      maxCapacity: 35,
      roomNumber: "Hall A",
      status: "active",
    },
    {
      batchCode: "EA-HSC-A1",
      name: "12th HSC Science & Maths",
      classId: classMap.get("12th-standard")!.id,
      primaryTeacherId: rajeshTeacher.id,
      subjectsText: "Mathematics, Science, English",
      startDate: "2026-06-10",
      startTime: "18:00",
      endTime: "20:00",
      daysOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      maxCapacity: 30,
      roomNumber: "Hall B",
      status: "active",
    },
  ];

  const insertedBatches = await db
    .insert(schema.batches)
    .values(
      batchConfigs.map((b) => ({
        ...b,
        academicYearId: ayCurrent.id,
      }))
    )
    .returning();

  const batchMap = new Map(insertedBatches.map((b) => [b.batchCode, b]));

  // Teacher assignments
  await db.insert(schema.teacherAssignments).values([
    {
      teacherId: istekharTeacher.id,
      classId: classMap.get("10th-standard")!.id,
      batchId: batchMap.get("EA-SSC-A1")!.id,
      subjectId: subjectMap.get("MATH")!.id,
      isPrimary: true,
    },
    {
      teacherId: istekharTeacher.id,
      classId: classMap.get("9th-standard")!.id,
      batchId: batchMap.get("EA-9TH-B1")!.id,
      subjectId: subjectMap.get("MATH")!.id,
      isPrimary: false,
    },
    {
      teacherId: priyaTeacher.id,
      classId: classMap.get("10th-standard")!.id,
      batchId: batchMap.get("EA-SSC-A1")!.id,
      subjectId: subjectMap.get("ENG")!.id,
      isPrimary: false,
    },
    {
      teacherId: priyaTeacher.id,
      classId: classMap.get("8th-standard")!.id,
      batchId: batchMap.get("EA-MID-A1")!.id,
      subjectId: subjectMap.get("ENG")!.id,
      isPrimary: true,
    },
    {
      teacherId: rajeshTeacher.id,
      classId: classMap.get("10th-standard")!.id,
      batchId: batchMap.get("EA-SSC-A1")!.id,
      subjectId: subjectMap.get("SCI")!.id,
      isPrimary: false,
    },
    {
      teacherId: rajeshTeacher.id,
      classId: classMap.get("12th-standard")!.id,
      batchId: batchMap.get("EA-HSC-A1")!.id,
      subjectId: subjectMap.get("SCI")!.id,
      isPrimary: true,
    },
    {
      teacherId: sunitaTeacher.id,
      classId: classMap.get("kg")!.id,
      batchId: batchMap.get("EA-KG-M1")!.id,
      subjectId: subjectMap.get("ALL")!.id,
      isPrimary: true,
    },
    {
      teacherId: sunitaTeacher.id,
      classId: classMap.get("4th-standard")!.id,
      batchId: batchMap.get("EA-PRI-A1")!.id,
      subjectId: subjectMap.get("HIN")!.id,
      isPrimary: true,
    },
  ]);

  // 6. Fee Structures
  const feeStructuresInserted = await db
    .insert(schema.feeStructures)
    .values([
      {
        name: "10th SSC Annual Package",
        classId: classMap.get("10th-standard")!.id,
        batchId: batchMap.get("EA-SSC-A1")!.id,
        academicYearId: ayCurrent.id,
        frequency: "installment",
        tuitionAmount: "24000.00",
        admissionFee: "1000.00",
        examFee: "1000.00",
        otherCharges: "0.00",
        dueDayOfMonth: 10,
        description: "Complete SSC coaching with test series & study notes.",
      },
      {
        name: "9th Standard Foundation Fee",
        classId: classMap.get("9th-standard")!.id,
        batchId: batchMap.get("EA-9TH-B1")!.id,
        academicYearId: ayCurrent.id,
        frequency: "installment",
        tuitionAmount: "20000.00",
        admissionFee: "1000.00",
        examFee: "1000.00",
        otherCharges: "0.00",
        dueDayOfMonth: 10,
        description: "Annual fee for 9th Standard Mathematics, Science & Languages.",
      },
      {
        name: "12th HSC Science Package",
        classId: classMap.get("12th-standard")!.id,
        batchId: batchMap.get("EA-HSC-A1")!.id,
        academicYearId: ayCurrent.id,
        frequency: "installment",
        tuitionAmount: "31000.00",
        admissionFee: "1500.00",
        examFee: "1500.00",
        otherCharges: "0.00",
        dueDayOfMonth: 10,
        description: "HSC Board intensive coaching & weekly mock tests.",
      },
      {
        name: "Primary & Middle Annual Fee",
        classId: classMap.get("4th-standard")!.id,
        batchId: batchMap.get("EA-PRI-A1")!.id,
        academicYearId: ayCurrent.id,
        frequency: "monthly",
        tuitionAmount: "12000.00",
        admissionFee: "500.00",
        examFee: "500.00",
        otherCharges: "0.00",
        dueDayOfMonth: 10,
        description: "All subjects primary foundation program.",
      },
    ])
    .returning();

  // 7. Students (10 realistic students across classes/batches)
  const studentSeeds = [
    {
      email: "student@excellenceacademy.in",
      code: "EA-2026-001",
      fullName: "Aarav Deshmukh",
      gender: "Male",
      dob: "2011-05-14",
      phone: "9892100001",
      parentName: "Ramesh Deshmukh",
      parentPhone: "9821100001",
      classSlug: "10th-standard",
      batchCode: "EA-SSC-A1",
      rollNumber: "SSC-01",
      totalFee: 26000,
      discount: 1000,
      paid: 20000,
      feeStatus: "partial",
    },
    {
      email: "zoya.khan@excellenceacademy.in",
      code: "EA-2026-002",
      fullName: "Zoya Khan",
      gender: "Female",
      dob: "2011-08-22",
      phone: "9892100002",
      parentName: "Imran Khan",
      parentPhone: "9821100002",
      classSlug: "10th-standard",
      batchCode: "EA-SSC-A1",
      rollNumber: "SSC-02",
      totalFee: 26000,
      discount: 0,
      paid: 26000,
      feeStatus: "paid",
    },
    {
      email: "rohan.kulkarni@excellenceacademy.in",
      code: "EA-2026-003",
      fullName: "Rohan Kulkarni",
      gender: "Male",
      dob: "2011-02-10",
      phone: "9892100003",
      parentName: "Suresh Kulkarni",
      parentPhone: "9821100003",
      classSlug: "10th-standard",
      batchCode: "EA-SSC-A1",
      rollNumber: "SSC-03",
      totalFee: 26000,
      discount: 0,
      paid: 12000,
      feeStatus: "overdue",
    },
    {
      email: "ananya.joshi@excellenceacademy.in",
      code: "EA-2026-004",
      fullName: "Ananya Joshi",
      gender: "Female",
      dob: "2011-11-05",
      phone: "9892100004",
      parentName: "Milind Joshi",
      parentPhone: "9821100004",
      classSlug: "10th-standard",
      batchCode: "EA-SSC-A1",
      rollNumber: "SSC-04",
      totalFee: 26000,
      discount: 2000,
      paid: 24000,
      feeStatus: "paid",
    },
    {
      email: "kabir.ansari@excellenceacademy.in",
      code: "EA-2026-005",
      fullName: "Kabir Ansari",
      gender: "Male",
      dob: "2012-03-19",
      phone: "9892100005",
      parentName: "Tariq Ansari",
      parentPhone: "9821100005",
      classSlug: "9th-standard",
      batchCode: "EA-9TH-B1",
      rollNumber: "9B-01",
      totalFee: 22000,
      discount: 0,
      paid: 15000,
      feeStatus: "partial",
    },
    {
      email: "sneha.bhoir@excellenceacademy.in",
      code: "EA-2026-006",
      fullName: "Sneha Bhoir",
      gender: "Female",
      dob: "2012-07-29",
      phone: "9892100006",
      parentName: "Prakash Bhoir",
      parentPhone: "9821100006",
      classSlug: "9th-standard",
      batchCode: "EA-9TH-B1",
      rollNumber: "9B-02",
      totalFee: 22000,
      discount: 1000,
      paid: 21000,
      feeStatus: "paid",
    },
    {
      email: "arjun.mhatre@excellenceacademy.in",
      code: "EA-2026-007",
      fullName: "Arjun Mhatre",
      gender: "Male",
      dob: "2013-01-12",
      phone: "9892100007",
      parentName: "Vikas Mhatre",
      parentPhone: "9821100007",
      classSlug: "8th-standard",
      batchCode: "EA-MID-A1",
      rollNumber: "8A-01",
      totalFee: 18500,
      discount: 0,
      paid: 10000,
      feeStatus: "partial",
    },
    {
      email: "meera.shinde@excellenceacademy.in",
      code: "EA-2026-008",
      fullName: "Meera Shinde",
      gender: "Female",
      dob: "2009-09-18",
      phone: "9892100008",
      parentName: "Sanjay Shinde",
      parentPhone: "9821100008",
      classSlug: "12th-standard",
      batchCode: "EA-HSC-A1",
      rollNumber: "HSC-01",
      totalFee: 34000,
      discount: 2000,
      paid: 25000,
      feeStatus: "partial",
    },
    {
      email: "faizan.shaikh@excellenceacademy.in",
      code: "EA-2026-009",
      fullName: "Faizan Shaikh",
      gender: "Male",
      dob: "2017-04-08",
      phone: "9892100009",
      parentName: "Salim Shaikh",
      parentPhone: "9821100009",
      classSlug: "4th-standard",
      batchCode: "EA-PRI-A1",
      rollNumber: "4A-01",
      totalFee: 13000,
      discount: 0,
      paid: 13000,
      feeStatus: "paid",
    },
    {
      email: "diya.sawant@excellenceacademy.in",
      code: "EA-2026-010",
      fullName: "Diya Sawant",
      gender: "Female",
      dob: "2021-06-25",
      phone: "9892100010",
      parentName: "Nitin Sawant",
      parentPhone: "9821100010",
      classSlug: "kg",
      batchCode: "EA-KG-M1",
      rollNumber: "KG-01",
      totalFee: 8500,
      discount: 0,
      paid: 5000,
      feeStatus: "partial",
    },
  ];

  const insertedStudents: (typeof schema.students.$inferSelect)[] = [];
  for (let idx = 0; idx < studentSeeds.length; idx++) {
    const s = studentSeeds[idx];
    const [sUser] = await db
      .insert(schema.users)
      .values({
        email: s.email,
        phone: s.phone,
        passwordHash: studentPass,
        role: "student",
        status: "active",
      })
      .returning();

    await db.insert(schema.profiles).values({
      userId: sUser.id,
      fullName: s.fullName,
      gender: s.gender,
      dateOfBirth: s.dob,
      address: "Baneli Gaon, Titwala East - 421102",
    });

    const [parent] = await db
      .insert(schema.parentsGuardians)
      .values({
        fullName: s.parentName,
        phone: s.parentPhone,
        relation: "Parent",
        address: "Titwala East, Thane - 421102",
        emergencyContact: s.parentPhone,
      })
      .returning();

    const cls = classMap.get(s.classSlug)!;
    const batch = batchMap.get(s.batchCode)!;

    const [student] = await db
      .insert(schema.students)
      .values({
        userId: sUser.id,
        studentCode: s.code,
        fullName: s.fullName,
        dateOfBirth: s.dob,
        gender: s.gender,
        phone: s.phone,
        email: s.email,
        address: "Baneli Gaon, Titwala East, Maharashtra 421102",
        classId: cls.id,
        batchId: batch.id,
        rollNumber: s.rollNumber,
        academicYearId: ayCurrent.id,
        parentId: parent.id,
        parentName: s.parentName,
        parentPhone: s.parentPhone,
        emergencyContact: s.parentPhone,
        admissionDate: "2026-06-15",
        status: "active",
      })
      .returning();

    insertedStudents.push(student);

    await db.insert(schema.studentEnrollments).values({
      studentId: student.id,
      classId: cls.id,
      batchId: batch.id,
      academicYearId: ayCurrent.id,
      rollNumber: s.rollNumber,
      status: "active",
    });

    const netPayable = s.totalFee - s.discount;
    const pending = Math.max(0, netPayable - s.paid);
    const [account] = await db
      .insert(schema.studentFeeAccounts)
      .values({
        studentId: student.id,
        academicYearId: ayCurrent.id,
        feeStructureId: feeStructuresInserted[0].id,
        totalFee: s.totalFee.toFixed(2),
        discountAmount: s.discount.toFixed(2),
        scholarshipAmount: "0.00",
        additionalCharges: "0.00",
        netPayable: netPayable.toFixed(2),
        paidAmount: s.paid.toFixed(2),
        pendingAmount: pending.toFixed(2),
        nextDueDate: pending > 0 ? isoDate(s.feeStatus === "overdue" ? -5 : 12) : null,
        status: s.feeStatus,
      })
      .returning();

    if (s.paid > 0) {
      const paymentDate = isoDate(-30 + idx * 2);
      const [payment] = await db
        .insert(schema.feePayments)
        .values({
          accountId: account.id,
          studentId: student.id,
          amount: s.paid.toFixed(2),
          paymentDate,
          paymentMethod: idx % 2 === 0 ? "upi" : "cash",
          referenceNumber: idx % 2 === 0 ? `UPI-EA-${10040 + idx}` : `CASH-${100 + idx}`,
          status: "completed",
          recordedBy: adminUser.id,
          remarks: "Initial academic installment",
        })
        .returning();

      await db.insert(schema.feeReceipts).values({
        paymentId: payment.id,
        receiptNumber: `EA-REC-2026-${String(idx + 1).padStart(4, "0")}`,
        studentId: student.id,
        amountPaid: s.paid.toFixed(2),
        balanceAfter: pending.toFixed(2),
        issuedBy: adminUser.id,
        metadataJson: {
          studentCode: s.code,
          studentName: s.fullName,
          className: cls.name,
        },
      });
    }
  }

  const demoStudent = insertedStudents[0];

  // 8. Attendance Sessions & Attendance (last 10 class days for SSC & 9th)
  const sscStudents = insertedStudents.filter(
    (st) => st.batchId === batchMap.get("EA-SSC-A1")!.id
  );
  const batch9Students = insertedStudents.filter(
    (st) => st.batchId === batchMap.get("EA-9TH-B1")!.id
  );

  for (let d = 9; d >= 0; d--) {
    const dateStr = isoDate(-d);
    const [sscSession] = await db
      .insert(schema.attendanceSessions)
      .values({
        classId: classMap.get("10th-standard")!.id,
        batchId: batchMap.get("EA-SSC-A1")!.id,
        sessionDate: dateStr,
        takenBy: istekharTeacher.userId,
        topic: d % 2 === 0 ? "Quadratic Equations & Board Problems" : "Chemical Reactions & Equations",
      })
      .returning();

    for (let i = 0; i < sscStudents.length; i++) {
      const status =
        d === 3 && i === 2
          ? "absent"
          : d === 1 && i === 0
          ? "late"
          : d === 5 && i === 2
          ? "absent"
          : "present";
      await db.insert(schema.attendance).values({
        sessionId: sscSession.id,
        studentId: sscStudents[i].id,
        batchId: batchMap.get("EA-SSC-A1")!.id,
        attendanceDate: dateStr,
        status,
        markedBy: istekharTeacher.userId,
      });
    }

    const [b9Session] = await db
      .insert(schema.attendanceSessions)
      .values({
        classId: classMap.get("9th-standard")!.id,
        batchId: batchMap.get("EA-9TH-B1")!.id,
        sessionDate: dateStr,
        takenBy: rajeshTeacher.userId,
        topic: "Laws of Motion & Geometry Practice",
      })
      .returning();

    for (let i = 0; i < batch9Students.length; i++) {
      await db.insert(schema.attendance).values({
        sessionId: b9Session.id,
        studentId: batch9Students[i].id,
        batchId: batchMap.get("EA-9TH-B1")!.id,
        attendanceDate: dateStr,
        status: d === 4 && i === 1 ? "absent" : "present",
        markedBy: rajeshTeacher.userId,
      });
    }
  }

  // 9. Timetable
  const sscBatch = batchMap.get("EA-SSC-A1")!;
  const b9Batch = batchMap.get("EA-9TH-B1")!;
  const priBatch = batchMap.get("EA-PRI-A1")!;
  const hscBatch = batchMap.get("EA-HSC-A1")!;

  await db.insert(schema.timetable).values([
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("MATH")!.id,
      teacherId: istekharTeacher.id,
      dayOfWeek: "Monday",
      startTime: "07:00",
      endTime: "08:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("SCI")!.id,
      teacherId: rajeshTeacher.id,
      dayOfWeek: "Monday",
      startTime: "08:00",
      endTime: "09:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("ENG")!.id,
      teacherId: priyaTeacher.id,
      dayOfWeek: "Tuesday",
      startTime: "07:00",
      endTime: "08:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("HIN")!.id,
      teacherId: sunitaTeacher.id,
      dayOfWeek: "Wednesday",
      startTime: "07:00",
      endTime: "08:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("MATH")!.id,
      teacherId: istekharTeacher.id,
      dayOfWeek: "Thursday",
      startTime: "07:00",
      endTime: "08:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("SCI")!.id,
      teacherId: rajeshTeacher.id,
      dayOfWeek: "Friday",
      startTime: "07:00",
      endTime: "08:00",
      roomNumber: "Hall A",
    },
    {
      classId: classMap.get("10th-standard")!.id,
      batchId: sscBatch.id,
      subjectId: subjectMap.get("MATH")!.id,
      teacherId: istekharTeacher.id,
      dayOfWeek: "Saturday",
      startTime: "07:00",
      endTime: "09:00",
      roomNumber: "Hall A",
      notes: "Weekly Test Series & Doubt Resolution",
    },
    {
      classId: classMap.get("9th-standard")!.id,
      batchId: b9Batch.id,
      subjectId: subjectMap.get("MATH")!.id,
      teacherId: istekharTeacher.id,
      dayOfWeek: "Monday",
      startTime: "17:15",
      endTime: "18:15",
      roomNumber: "Room 201",
    },
    {
      classId: classMap.get("9th-standard")!.id,
      batchId: b9Batch.id,
      subjectId: subjectMap.get("SCI")!.id,
      teacherId: rajeshTeacher.id,
      dayOfWeek: "Wednesday",
      startTime: "17:15",
      endTime: "18:15",
      roomNumber: "Room 201",
    },
    {
      classId: classMap.get("4th-standard")!.id,
      batchId: priBatch.id,
      subjectId: subjectMap.get("ALL")!.id,
      teacherId: sunitaTeacher.id,
      dayOfWeek: "Monday",
      startTime: "15:00",
      endTime: "17:00",
      roomNumber: "Room 102",
    },
    {
      classId: classMap.get("12th-standard")!.id,
      batchId: hscBatch.id,
      subjectId: subjectMap.get("SCI")!.id,
      teacherId: rajeshTeacher.id,
      dayOfWeek: "Tuesday",
      startTime: "18:00",
      endTime: "20:00",
      roomNumber: "Hall B",
    },
  ]);

  // 10. Notices (including active urgent, important, normal, and 1 expired notice)
  await db.insert(schema.notices).values([
    {
      title: "Admission Open for Academic Year 2027–28 (KG to 12th Standard)",
      description:
        "Registrations are now open for all Maharashtra State Board classes from KG to 12th Standard. Limited seats per batch for personal attention. Visit Tekri, Baneli Gaon, Titwala East or call 9987375086.",
      category: "admission",
      priority: "urgent",
      publishAt: daysFromNow(-5),
      expiryAt: daysFromNow(90),
      status: "published",
      isPublic: true,
      showInTicker: true,
      createdBy: adminUser.id,
    },
    {
      title: "Monthly Unit Test Series Schedule Announced (9th, 10th SSC & 12th HSC)",
      description:
        "Unit Test 2 commences next Saturday from 8:00 AM to 10:00 AM. Subjects: Mathematics Part I & II, Science, and English. Syllabus notes are uploaded in the Student Portal.",
      category: "exam",
      priority: "important",
      publishAt: daysFromNow(-3),
      expiryAt: daysFromNow(25),
      status: "published",
      isPublic: true,
      showInTicker: true,
      createdBy: adminUser.id,
    },
    {
      title: "New Morning & Evening Foundation Batches Starting Soon",
      description:
        "Special small-group batches for English, Hindi, Mathematics & Science for 5th to 10th Standard students start on the 1st of next month.",
      category: "batch",
      priority: "important",
      publishAt: daysFromNow(-2),
      expiryAt: daysFromNow(40),
      status: "published",
      isPublic: true,
      showInTicker: true,
      createdBy: adminUser.id,
    },
    {
      title: "Parent-Teacher Progress Meeting (PTM) – This Sunday",
      description:
        "Parents of 8th, 9th, and 10th SSC students are requested to attend the PTM between 10:00 AM and 1:00 PM to review test marks and attendance reports with Istekhar Sir.",
      category: "ptm",
      priority: "normal",
      publishAt: daysFromNow(-1),
      expiryAt: daysFromNow(14),
      status: "published",
      isPublic: true,
      showInTicker: false,
      createdBy: adminUser.id,
    },
    {
      title: "Fee Submission Reminder for Q3 Installment",
      description:
        "Kindly clear pending quarterly tuition fees before the 10th of the month at the academy office or via UPI to avoid late fee charges.",
      category: "fee",
      priority: "important",
      publishAt: daysFromNow(-4),
      expiryAt: daysFromNow(20),
      status: "published",
      isPublic: false,
      showInTicker: false,
      createdBy: adminUser.id,
    },
    {
      title: "Archived Monsoon Holiday Circular",
      description: "This notice has expired and should automatically disappear from active lists.",
      category: "holiday",
      priority: "normal",
      publishAt: daysFromNow(-60),
      expiryAt: daysFromNow(-10),
      status: "published",
      isPublic: true,
      showInTicker: true,
      createdBy: adminUser.id,
    },
  ]);

  // 11. Video Categories & Videos
  const [vcMath, vcScience, vcLang] = await db
    .insert(schema.videoCategories)
    .values([
      { name: "Mathematics Mastery", slug: "mathematics", description: "Algebra & Geometry lessons", displayOrder: 1 },
      { name: "Science Explorations", slug: "science", description: "Physics, Chemistry & Biology", displayOrder: 2 },
      { name: "English & Hindi", slug: "languages", description: "Grammar, essay & board prep", displayOrder: 3 },
    ])
    .returning();

  await db.insert(schema.videos).values([
    {
      title: "SSC Class 10 Algebra: Quadratic Equations Complete Concept",
      description:
        "Master factorization, formula method, and word problems for Maharashtra SSC Board Mathematics Part 1 with Istekhar Ahmad.",
      thumbnailUrl: "/images/video-math.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      videoSource: "external",
      durationSeconds: 740,
      subjectId: subjectMap.get("MATH")!.id,
      classId: classMap.get("10th-standard")!.id,
      teacherId: istekharTeacher.id,
      categoryId: vcMath.id,
      visibility: "public",
      approvalStatus: "approved",
      isPublished: true,
      viewsCount: 412,
      uploadedBy: istekharTeacher.userId,
      approvedBy: adminUser.id,
    },
    {
      title: "Class 10 Science: Chemical Reactions & Equations Explained",
      description:
        "Visual breakdown of balancing equations, types of chemical reactions, and important SSC board questions.",
      thumbnailUrl: "/images/video-science.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
      videoSource: "external",
      durationSeconds: 615,
      subjectId: subjectMap.get("SCI")!.id,
      classId: classMap.get("10th-standard")!.id,
      teacherId: rajeshTeacher.id,
      categoryId: vcScience.id,
      visibility: "public",
      approvalStatus: "approved",
      isPublished: true,
      viewsCount: 328,
      uploadedBy: rajeshTeacher.userId,
      approvedBy: adminUser.id,
    },
    {
      title: "English Grammar Mastery: Active & Passive Voice + Direct Speech",
      description:
        "Score full marks in English grammar sections with clear transformation rules and practice examples.",
      thumbnailUrl: "/images/video-english.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
      videoSource: "external",
      durationSeconds: 530,
      subjectId: subjectMap.get("ENG")!.id,
      classId: classMap.get("9th-standard")!.id,
      teacherId: priyaTeacher.id,
      categoryId: vcLang.id,
      visibility: "public",
      approvalStatus: "approved",
      isPublished: true,
      viewsCount: 289,
      uploadedBy: priyaTeacher.userId,
      approvedBy: adminUser.id,
    },
    {
      title: "Hindi Vyakaran: Alankar, Samas & Letter Writing Format",
      description:
        "Complete revision of Hindi grammar rules and board-standard Patra Lekhan format.",
      thumbnailUrl: "/images/video-hindi.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4",
      videoSource: "external",
      durationSeconds: 480,
      subjectId: subjectMap.get("HIN")!.id,
      classId: classMap.get("8th-standard")!.id,
      teacherId: sunitaTeacher.id,
      categoryId: vcLang.id,
      visibility: "public",
      approvalStatus: "approved",
      isPublished: true,
      viewsCount: 215,
      uploadedBy: sunitaTeacher.userId,
      approvedBy: adminUser.id,
    },
    {
      title: "SSC Prelim Paper Solution (Enrolled Students Only)",
      description:
        "Step-by-step private walkthrough of Excellence Academy SSC Prelim Mock Paper 1.",
      thumbnailUrl: "/images/video-math.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
      videoSource: "external",
      durationSeconds: 920,
      subjectId: subjectMap.get("MATH")!.id,
      classId: classMap.get("10th-standard")!.id,
      teacherId: istekharTeacher.id,
      categoryId: vcMath.id,
      visibility: "students_only",
      approvalStatus: "approved",
      isPublished: true,
      viewsCount: 84,
      uploadedBy: istekharTeacher.userId,
      approvedBy: adminUser.id,
    },
    {
      title: "HSC Physics: Rotational Dynamics Problem Set (Pending Approval)",
      description: "Teacher-uploaded problem set awaiting admin review before publishing.",
      thumbnailUrl: "/images/video-science.svg",
      videoUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      videoSource: "external",
      durationSeconds: 660,
      subjectId: subjectMap.get("SCI")!.id,
      classId: classMap.get("12th-standard")!.id,
      teacherId: rajeshTeacher.id,
      categoryId: vcScience.id,
      visibility: "public",
      approvalStatus: "pending",
      isPublished: false,
      viewsCount: 0,
      uploadedBy: rajeshTeacher.userId,
    },
  ]);

  // 12. Assignments / Homework
  const [hw1] = await db
    .insert(schema.assignments)
    .values([
      {
        title: "Practice Set 2.4 – Quadratic Equations",
        description: "Solve all 10 word problems from Maharashtra State Board Algebra Practice Set 2.4 in your homework notebook.",
        type: "homework",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("MATH")!.id,
        teacherId: istekharTeacher.id,
        dueDate: isoDate(4),
        maxMarks: 20,
        status: "active",
      },
      {
        title: "Science Chapter 3: Chemical Equations Worksheet",
        description: "Balance the 15 equations listed in the worksheet and classify reaction types.",
        type: "assignment",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("SCI")!.id,
        teacherId: rajeshTeacher.id,
        dueDate: isoDate(6),
        maxMarks: 25,
        status: "active",
      },
      {
        title: "English Essay & Formal Letter Practice",
        description: "Write a formal letter to the Municipal Officer regarding street lights and one 250-word essay on Importance of Education.",
        type: "homework",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("ENG")!.id,
        teacherId: priyaTeacher.id,
        dueDate: isoDate(5),
        maxMarks: 20,
        status: "active",
      },
    ])
    .returning();

  await db.insert(schema.homeworkSubmissions).values({
    assignmentId: hw1.id,
    studentId: demoStudent.id,
    content: "Completed all 10 problems in Algebra Practice Set 2.4. Verified discriminant calculations.",
    marksObtained: "18.50",
    feedback: "Very neat steps and accurate factorization. Keep it up!",
    status: "graded",
  });

  // 13. Examinations & Results
  const [examCompleted, examUpcoming1, examUpcoming2] = await db
    .insert(schema.examinations)
    .values([
      {
        title: "SSC Unit Test 1 – Mathematics",
        examType: "unit_test",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("MATH")!.id,
        examDate: isoDate(-12),
        startTime: "08:00",
        endTime: "09:30",
        maxMarks: 50,
        passingMarks: 18,
        roomNumber: "Hall A",
        syllabus: "Chapters 1 & 2: Linear Equations and Quadratic Equations",
        status: "results_published",
        createdBy: adminUser.id,
      },
      {
        title: "SSC Unit Test 2 – Science & Technology",
        examType: "unit_test",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("SCI")!.id,
        examDate: isoDate(7),
        startTime: "08:00",
        endTime: "09:30",
        maxMarks: 50,
        passingMarks: 18,
        roomNumber: "Hall A",
        syllabus: "Gravitation, Periodic Classification, Chemical Reactions",
        status: "scheduled",
        createdBy: adminUser.id,
      },
      {
        title: "9th Standard Weekly Test – Algebra & Geometry",
        examType: "weekly_test",
        classId: classMap.get("9th-standard")!.id,
        batchId: b9Batch.id,
        subjectId: subjectMap.get("MATH")!.id,
        examDate: isoDate(5),
        startTime: "17:15",
        endTime: "18:30",
        maxMarks: 40,
        passingMarks: 14,
        roomNumber: "Room 201",
        syllabus: "Sets, Real Numbers & Basic Concepts in Geometry",
        status: "scheduled",
        createdBy: adminUser.id,
      },
    ])
    .returning();

  const [examCompletedSci] = await db
    .insert(schema.examinations)
    .values([
      {
        title: "SSC Unit Test 1 – Science",
        examType: "unit_test",
        classId: classMap.get("10th-standard")!.id,
        batchId: sscBatch.id,
        subjectId: subjectMap.get("SCI")!.id,
        examDate: isoDate(-8),
        startTime: "08:00",
        endTime: "09:30",
        maxMarks: 50,
        passingMarks: 18,
        roomNumber: "Hall A",
        syllabus: "Gravitation & Effects of Electric Current",
        status: "results_published",
        createdBy: adminUser.id,
      },
    ])
    .returning();

  const sscMarks = [46, 48, 34, 45];
  const sscSciMarks = [44, 47, 36, 43];
  for (let i = 0; i < sscStudents.length; i++) {
    const m = sscMarks[i] ?? 40;
    const pct = (m / 50) * 100;
    await db.insert(schema.examResults).values({
      examinationId: examCompleted.id,
      studentId: sscStudents[i].id,
      marksObtained: m.toFixed(2),
      maxMarks: 50,
      percentage: pct.toFixed(2),
      grade: pct >= 90 ? "A+" : pct >= 75 ? "A" : pct >= 60 ? "B" : "C",
      remarks: pct >= 85 ? "Excellent analytical accuracy" : "Focus on geometry proofs",
      enteredBy: istekharTeacher.userId,
    });

    const ms = sscSciMarks[i] ?? 40;
    const pctS = (ms / 50) * 100;
    await db.insert(schema.examResults).values({
      examinationId: examCompletedSci.id,
      studentId: sscStudents[i].id,
      marksObtained: ms.toFixed(2),
      maxMarks: 50,
      percentage: pctS.toFixed(2),
      grade: pctS >= 90 ? "A+" : pctS >= 75 ? "A" : pctS >= 60 ? "B" : "C",
      remarks: "Good conceptual understanding",
      enteredBy: rajeshTeacher.userId,
    });
  }

  // Keep references used so no lint warnings
  void examUpcoming1;
  void examUpcoming2;

  // 14. Admission Enquiries
  await db.insert(schema.admissionEnquiries).values([
    {
      studentName: "Omkar Jadhav",
      parentName: "Mahesh Jadhav",
      phone: "9823456701",
      email: "mahesh.jadhav@example.com",
      interestedClass: "10th Standard (SSC)",
      message: "Looking for morning batch admission for 2027-28 SSC Board preparation.",
      source: "website",
      status: "new",
    },
    {
      studentName: "Sara Sheikh",
      parentName: "Nadeem Sheikh",
      phone: "9823456702",
      interestedClass: "8th Standard",
      message: "Need details on Science and Mathematics coaching timings in Titwala East.",
      source: "website",
      status: "contacted",
      internalNotes: "Spoke with father, scheduled academy visit on Saturday 5 PM.",
      followUpDate: isoDate(2),
    },
    {
      studentName: "Pranav Gaikwad",
      parentName: "Santosh Gaikwad",
      phone: "9823456703",
      interestedClass: "12th Standard (HSC)",
      message: "Interested in Physics, Chemistry & Maths batch.",
      source: "contact_form",
      status: "interested",
      internalNotes: "Shared fee brochure and timetable.",
      followUpDate: isoDate(3),
    },
    {
      studentName: "Aarya Pawar",
      parentName: "Kiran Pawar",
      phone: "9823456704",
      interestedClass: "KG",
      message: "Enquiring for KG morning foundation batch.",
      source: "walk_in",
      status: "admission_completed",
      internalNotes: "Enrolled in KG Little Stars Morning.",
    },
  ]);

  // 15. Gallery
  await db.insert(schema.gallery).values([
    {
      title: "Interactive Mathematics Problem-Solving Session",
      description: "Istekhar Ahmad Sir guiding SSC students through board geometry proofs.",
      category: "classroom",
      imageUrl: "/images/gallery-classroom.svg",
      displayOrder: 1,
      uploadedBy: adminUser.id,
    },
    {
      title: "SSC Toppers Felicitation Ceremony",
      description: "Celebrating our 90%+ achievers in the Maharashtra State Board examinations.",
      category: "achievements",
      imageUrl: "/images/gallery-trophy.svg",
      displayOrder: 2,
      uploadedBy: adminUser.id,
    },
    {
      title: "Weekly Test Series & Doubt Clearing Clinic",
      description: "Dedicated one-on-one doubt solving after every weekly assessment.",
      category: "academic",
      imageUrl: "/images/gallery-test.svg",
      displayOrder: 3,
      uploadedBy: adminUser.id,
    },
    {
      title: "Annual Excellence Award & Parents Meet",
      description: "Parents, teachers, and students celebrating academic progress together.",
      category: "celebrations",
      imageUrl: "/images/gallery-celebration.svg",
      displayOrder: 4,
      uploadedBy: adminUser.id,
    },
    {
      title: "Science Practical & Concept Workshop",
      description: "Hands-on Science models and visual experiments for 8th to 10th students.",
      category: "events",
      imageUrl: "/images/gallery-science.svg",
      displayOrder: 5,
      uploadedBy: adminUser.id,
    },
    {
      title: "Primary & KG Joyful Learning Batch",
      description: "Activity-based English, Hindi, and Number foundation for young learners.",
      category: "classroom",
      imageUrl: "/images/gallery-primary.svg",
      displayOrder: 6,
      uploadedBy: adminUser.id,
    },
  ]);

  // 16. Testimonials & Results
  await db.insert(schema.testimonials).values([
    {
      authorName: "Aarav Deshmukh",
      authorRole: "Student",
      classOrBatch: "10th SSC Batch",
      achievementBadge: "94.6% in SSC Prelims",
      quote:
        "Istekhar Sir explains every Mathematics and Science concept from the basics. Weekly unit tests and instant doubt solving removed all my exam fear!",
      rating: 5,
      scoreHighlight: "94.6%",
      displayOrder: 1,
    },
    {
      authorName: "Mrs. Farida Khan",
      authorRole: "Parent",
      classOrBatch: "Parent of Zoya Khan (10th SSC)",
      achievementBadge: "Top Performer",
      quote:
        "Excellence Academy gives genuine personal attention to every child. Regular attendance updates and parent meetings kept us confident throughout the year.",
      rating: 5,
      scoreHighlight: "96.2%",
      displayOrder: 2,
    },
    {
      authorName: "Ananya Joshi",
      authorRole: "Alumni",
      classOrBatch: "SSC Topper 2025",
      achievementBadge: "95.4% SSC Board",
      quote:
        "Joining Excellence Academy in 8th standard transformed my confidence in Maths and English. The teachers truly care about every student's success.",
      rating: 5,
      scoreHighlight: "95.4%",
      displayOrder: 3,
    },
    {
      authorName: "Mr. Milind Kulkarni",
      authorRole: "Parent",
      classOrBatch: "Parent of Class 9 Student",
      achievementBadge: "Consistent Improvement",
      quote:
        "Best coaching institute in Titwala East! Clean environment, disciplined batches, and structured Maharashtra Board test series.",
      rating: 5,
      scoreHighlight: "88% → 93%",
      displayOrder: 4,
    },
  ]);

  // 17. Website Settings & Sections (Dynamic CMS)
  const defaultSiteConfig = {
    instituteName: "Excellence Academy",
    tagline: "The Path to Success",
    directorName: "Istekhar Ahmad",
    directorTitle: "Director & Teacher",
    phone: "9987375086",
    whatsappNumber: "919987375086",
    email: "admissions@excellenceacademy.in",
    address: "Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East – 421102, Maharashtra, India.",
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
      "Led by Director & Senior Educator Istekhar Ahmad, Excellence Academy combines structured Maharashtra State Board coaching, regular unit test series, dedicated doubt-solving clinics, and individual student progress tracking to help every learner achieve their highest potential.",
    seoTitle: "Excellence Academy – The Path to Success | Coaching Classes KG to 12th Titwala East",
    seoDescription:
      "Premier Maharashtra State Board coaching institute in Titwala East for KG to 12th Standard. Expert teaching by Istekhar Ahmad, regular test series, and personal attention.",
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
    updatedBy: adminUser.id,
  }).onConflictDoNothing();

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
  ).onConflictDoNothing();

  // 18. Notifications for Admin, Teacher, Student
  await db.insert(schema.notifications).values([
    {
      userId: adminUser.id,
      title: "New Admission Enquiry Received",
      message: "Omkar Jadhav (10th Standard SSC) submitted an admission enquiry via the website.",
      type: "enquiry",
      linkUrl: "/admin/enquiries",
    },
    {
      userId: adminUser.id,
      title: "Teacher Video Pending Approval",
      message: "Prof. Rajesh Verma uploaded 'HSC Physics: Rotational Dynamics Problem Set' for approval.",
      type: "video",
      linkUrl: "/admin/videos",
    },
    {
      userId: istekharTeacher.userId,
      title: "Batch Schedule Confirmed",
      message: "10th SSC Toppers Batch A weekly test is scheduled for this Saturday 7:00 AM.",
      type: "notice",
      linkUrl: "/teacher/timetable",
    },
    {
      userId: demoStudent.userId,
      title: "SSC Unit Test 1 Results Published",
      message: "You scored 46/50 (92%) in SSC Unit Test 1 – Mathematics! View full report card.",
      type: "exam",
      linkUrl: "/student/results",
    },
    {
      userId: demoStudent.userId,
      title: "New Homework Assigned",
      message: "Practice Set 2.4 – Quadratic Equations has been assigned by Istekhar Ahmad Sir.",
      type: "assignment",
      linkUrl: "/student/learning",
    },
  ]);

  // 19. Audit Log
  await db.insert(schema.auditLogs).values({
    actorId: adminUser.id,
    actorRole: "admin",
    action: "SYSTEM_INITIALIZED",
    entityType: "database",
    entityId: "seed",
    detailsJson: {
      message: "Initial Excellence Academy PostgreSQL database seeded.",
      academicYear: "2026-27",
    },
  });
}

// Allow running directly via `npx tsx src/db/seed.ts`
if (typeof require !== "undefined" && require.main === module) {
  import("./index")
    .then(({ ensureDatabaseReady }) => ensureDatabaseReady())
    .then(() => {
      console.log("Database initialized and seeded successfully.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Seed error:", err);
      process.exit(1);
    });
}
