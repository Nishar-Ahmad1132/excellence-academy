# Excellence Academy – The Path to Success

**Complete Coaching Institute Website & Educational Management System** built with Next.js 16, TypeScript, Tailwind CSS, Framer Motion, Drizzle ORM, and PostgreSQL (with Supabase support and zero-config local PostgreSQL persistence).

- **Director & Lead Teacher:** Istekhar Ahmad
- **Contact:** 9987375086
- **Address:** Tekri, Near Faizan-e-Syed Masjid, Baneli Gaon, Titwala East – 421102, Maharashtra, India
- **Classes Offered:** KG to 12th Standard (Maharashtra State Board)
- **Subjects:** All Subjects, English, Hindi, Mathematics, Science

---

## Core Modules Implemented

1. **Public Website (`/`)**:
   - Sticky responsive navbar, announcement ticker, Hero section ("Dream Big... Achieve Bigger!"), live Important Notifications with auto-expiry, General Information, Courses & Classes (KG–12th), Why Choose Us, Teachers directory, Public Video Learning Hub (filtered by Class & Subject), Category Gallery with lightbox, Testimonials & Results, Google Maps + WhatsApp + Online Admission Enquiry Form, and Footer.
2. **Authentication & RBAC (`/login`, `/forgot-password`, `/reset-password`)**:
   - HTTP-only signed JWT sessions (`jose`), `bcryptjs` password hashing, Next.js 16 `proxy.ts` boundary protection, live database status & role verification on every server route, password reset tokens, and sliding-window rate limiting.
3. **Admin Dashboard (`/admin`)**:
   - Real-time KPIs & interactive charts (monthly fee collection, attendance trends, class distribution, fee status).
   - **Students**: Search, filters, pagination, sorting, complete profile drawer, batch transfer, class promotion, bulk CSV import, activate/deactivate.
   - **Teachers, Classes, Subjects, Academic Years & Batches**: Full CRUD with automatic teacher schedule & room conflict detection.
   - **Attendance**: Individual & bulk attendance marking, duplicate prevention, percentage calculation, and low-attendance (<75%) alerts.
   - **Fee Management & PDF Receipts**: Discounts, scholarships, additional charges, manual payment recording (Cash/UPI/Bank Transfer/Other), automatic balance calculation, and official downloadable PDF receipts.
   - **Timetable, Notices, Video Approval Queue, Admission Enquiries, Exams & Homework, Dynamic Website CMS** (Draft/Preview/Publish, section reordering & toggling, gallery & testimonials manager), **Reports** (PDF, Excel `.xlsx`, CSV), and **Audit Logs**.
4. **Teacher Dashboard (`/teacher`)**:
   - Scoped to assigned batches/students: view batches & student performance, mark attendance, view weekly timetable, upload videos (routed for admin approval), post homework, schedule tests & enter marks, update permitted profile details.
5. **Student Dashboard (`/student`)**:
   - Scoped strictly to own records: overview, profile, read-only attendance history, fee dashboard & downloadable PDF receipts, weekly timetable, learning videos (including student-only videos), interactive homework submission, exam schedules & results.

---

## Local Setup & Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for zero-config local dev)
cp .env.example .env.local

# 3. Start development server (auto-initializes PostgreSQL schema & realistic seed data on first run)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Seeded Development Accounts

*(Available in development mode for testing; change all passwords or remove seed data before going live)*

- **Admin (Director):** `admin@excellenceacademy.in` / `Admin@123`
- **Teacher (Istekhar Ahmad):** `istekhar@excellenceacademy.in` / `Teacher@123`
- **Student (Aarav Deshmukh):** `student@excellenceacademy.in` / `Student@123`

---

## PostgreSQL & Supabase Configuration

1. Create a Supabase project (or managed PostgreSQL instance).
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) in the SQL Editor.
3. Run [`supabase/rls_policies.sql`](supabase/rls_policies.sql) to enable Row Level Security policies.
4. Create two Supabase Storage buckets: `excellence-public` (public) and `excellence-private` (private).
5. Set `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or your hosting provider's environment settings.

---

## Scripts & Verification

```bash
npm run lint         # ESLint check
npx tsc --noEmit     # TypeScript strict typecheck
npx vitest run       # Automated database, auth & security tests
npm run build        # Production Next.js build
npm run start        # Start production server
```

---

## Production Deployment (Vercel / Node Server)

1. Push the repository to GitHub/GitLab.
2. Import into Vercel (or deploy to a Node.js 20.9+ server).
3. Configure all environment variables from `.env.example` (set a strong 32+ character `AUTH_SECRET` and your PostgreSQL `DATABASE_URL`).
4. Run `npx tsx src/db/seed.ts` once against your production database to create the initial Admin account, then immediately change the admin password.















subpase postgresql
Password ---> ExcellenceAcademy@1132


postgresql://postgres.iywqvfrzssmauqsoppgq:[YOUR-DATABASE-PASSWORD]@aws-0-eu-west-1.pooler.supabase.com:5432/postgres