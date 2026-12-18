import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

const STUDENT_NAV: NavItem[] = [
  { label: "Dashboard Overview", href: "/student", icon: "dashboard" },
  { label: "My Profile", href: "/student/profile", icon: "profile" },
  { label: "Attendance", href: "/student/attendance", icon: "attendance" },
  { label: "Fee Dashboard & Receipts", href: "/student/fees", icon: "fees" },
  { label: "Weekly Timetable", href: "/student/timetable", icon: "timetable" },
  { label: "Videos & Homework", href: "/student/learning", icon: "learning" },
  { label: "Exams & Results", href: "/student/results", icon: "results" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "student" && user.role !== "admin") redirect(`/${user.role}`);

  return (
    <DashboardShell
      role="student"
      userName={user.fullName}
      userEmail={user.email}
      navItems={STUDENT_NAV}
    >
      {children}
    </DashboardShell>
  );
}
