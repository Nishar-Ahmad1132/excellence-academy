import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard Overview", href: "/admin", icon: "dashboard" },
  { label: "Students", href: "/admin/students", icon: "students" },
  { label: "Teachers", href: "/admin/teachers", icon: "teachers" },
  { label: "Classes & Subjects", href: "/admin/classes", icon: "classes" },
  { label: "Batches", href: "/admin/batches", icon: "batches" },
  { label: "Attendance", href: "/admin/attendance", icon: "attendance" },
  { label: "Fees & Receipts", href: "/admin/fees", icon: "fees" },
  { label: "Timetable", href: "/admin/timetable", icon: "timetable" },
  { label: "Notices & Circulars", href: "/admin/notices", icon: "notices" },
  { label: "Video Library", href: "/admin/videos", icon: "videos" },
  { label: "Admission Enquiries", href: "/admin/enquiries", icon: "enquiries" },
  { label: "Exams & Homework", href: "/admin/academics", icon: "academics" },
  { label: "Website CMS", href: "/admin/cms", icon: "cms" },
  { label: "Reports & Exports", href: "/admin/reports", icon: "reports" },
  { label: "Audit Logs", href: "/admin/audit-logs", icon: "audit" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") redirect(`/${user.role}`);

  return (
    <DashboardShell
      role="admin"
      userName={user.fullName}
      userEmail={user.email}
      navItems={ADMIN_NAV}
    >
      {children}
    </DashboardShell>
  );
}
