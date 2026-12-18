import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { DashboardShell, type NavItem } from "@/components/dashboard/dashboard-shell";

export const dynamic = "force-dynamic";

const TEACHER_NAV: NavItem[] = [
  { label: "Teacher Overview", href: "/teacher", icon: "dashboard" },
  { label: "My Batches & Students", href: "/teacher/batches", icon: "batches" },
  { label: "Mark Attendance", href: "/teacher/attendance", icon: "attendance" },
  { label: "Weekly Timetable", href: "/teacher/timetable", icon: "timetable" },
  { label: "Upload Videos", href: "/teacher/videos", icon: "videos" },
  { label: "Homework, Tests & Marks", href: "/teacher/academics", icon: "academics" },
  { label: "My Profile", href: "/teacher/profile", icon: "profile" },
];

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "teacher" && user.role !== "admin") redirect(`/${user.role}`);

  return (
    <DashboardShell
      role="teacher"
      userName={user.fullName}
      userEmail={user.email}
      navItems={TEACHER_NAV}
    >
      {children}
    </DashboardShell>
  );
}
