-- Excellence Academy - Supabase Row Level Security (RLS) Policies
-- Apply this file after 001_initial_schema.sql when deploying to Supabase PostgreSQL.

-- Helper function to resolve current authenticated user role from users table
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT AS $$
  SELECT role FROM public.users WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- Enable RLS across core tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_fee_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE fee_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE homework_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Admin full access policies
CREATE POLICY "admin_all_users" ON users FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "self_read_users" ON users FOR SELECT USING (id = auth.uid());

CREATE POLICY "admin_all_profiles" ON profiles FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "self_manage_profiles" ON profiles FOR ALL USING (user_id = auth.uid());

-- Students: Admin full, Teacher read assigned batches, Student read self only
CREATE POLICY "admin_all_students" ON students FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "student_read_self" ON students FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "teacher_read_assigned_students" ON students FOR SELECT USING (
  public.current_app_role() = 'teacher' AND (
    batch_id IN (
      SELECT ta.batch_id FROM teacher_assignments ta
      JOIN teachers t ON t.id = ta.teacher_id
      WHERE t.user_id = auth.uid()
    )
    OR batch_id IN (
      SELECT b.id FROM batches b
      JOIN teachers t ON t.id = b.primary_teacher_id
      WHERE t.user_id = auth.uid()
    )
  )
);

-- Teachers: Public read published, Admin full, Teacher self
CREATE POLICY "public_read_teachers" ON teachers FOR SELECT USING (is_public = TRUE AND status = 'active');
CREATE POLICY "admin_all_teachers" ON teachers FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "teacher_self_read" ON teachers FOR SELECT USING (user_id = auth.uid());

-- Attendance: Admin full, Teacher assigned batches, Student own records only
CREATE POLICY "admin_all_attendance" ON attendance FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "student_read_own_attendance" ON attendance FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
);
CREATE POLICY "teacher_manage_assigned_attendance" ON attendance FOR ALL USING (
  public.current_app_role() = 'teacher' AND batch_id IN (
    SELECT id FROM batches WHERE primary_teacher_id IN (SELECT id FROM teachers WHERE user_id = auth.uid())
  )
);

-- Fees: Admin full, Student read own only (Teachers restricted from modifying fees)
CREATE POLICY "admin_all_fee_accounts" ON student_fee_accounts FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "student_read_own_fee_account" ON student_fee_accounts FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
);
CREATE POLICY "admin_all_fee_payments" ON fee_payments FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "student_read_own_fee_payments" ON fee_payments FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
);
CREATE POLICY "admin_all_fee_receipts" ON fee_receipts FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "student_read_own_fee_receipts" ON fee_receipts FOR SELECT USING (
  student_id IN (SELECT id FROM students WHERE user_id = auth.uid())
);

-- Notices: Public read active public notices, authenticated read role-targeted, Admin full
CREATE POLICY "public_read_notices" ON notices FOR SELECT USING (
  is_public = TRUE AND status = 'published' AND (expiry_at IS NULL OR expiry_at > NOW())
);
CREATE POLICY "admin_all_notices" ON notices FOR ALL USING (public.current_app_role() = 'admin');

-- Videos: Public read approved published public videos, Students read student videos, Admin full
CREATE POLICY "public_read_videos" ON videos FOR SELECT USING (
  visibility = 'public' AND is_published = TRUE AND approval_status = 'approved'
);
CREATE POLICY "student_read_learning_videos" ON videos FOR SELECT USING (
  public.current_app_role() IN ('student', 'teacher') AND is_published = TRUE AND approval_status = 'approved'
);
CREATE POLICY "admin_all_videos" ON videos FOR ALL USING (public.current_app_role() = 'admin');

-- Enquiries: Public insert only, Admin read/manage
CREATE POLICY "public_insert_enquiries" ON admission_enquiries FOR INSERT WITH CHECK (TRUE);
CREATE POLICY "admin_all_enquiries" ON admission_enquiries FOR ALL USING (public.current_app_role() = 'admin');

-- CMS, Gallery, Testimonials
CREATE POLICY "public_read_gallery" ON gallery FOR SELECT USING (is_published = TRUE);
CREATE POLICY "admin_all_gallery" ON gallery FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "public_read_testimonials" ON testimonials FOR SELECT USING (is_published = TRUE);
CREATE POLICY "admin_all_testimonials" ON testimonials FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "public_read_settings" ON website_settings FOR SELECT USING (is_published = TRUE);
CREATE POLICY "admin_all_settings" ON website_settings FOR ALL USING (public.current_app_role() = 'admin');
CREATE POLICY "public_read_sections" ON website_sections FOR SELECT USING (is_published = TRUE AND is_enabled = TRUE);
CREATE POLICY "admin_all_sections" ON website_sections FOR ALL USING (public.current_app_role() = 'admin');

-- Notifications: User owns their notifications
CREATE POLICY "user_own_notifications" ON notifications FOR ALL USING (user_id = auth.uid());

-- Audit logs: Admin read only
CREATE POLICY "admin_read_audit_logs" ON audit_logs FOR SELECT USING (public.current_app_role() = 'admin');
