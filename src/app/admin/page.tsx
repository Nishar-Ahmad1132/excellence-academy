"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  CreditCard,
  GraduationCap,
  Megaphone,
  UserCheck,
  Users,
  Video,
} from "lucide-react";
import { BarChartCard, DonutBreakdownCard, type ChartPoint } from "@/components/ui/charts";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { formatCurrency, formatDate } from "@/lib/utils";

interface OverviewData {
  stats: {
    totalStudents: number;
    activeStudents: number;
    totalTeachers: number;
    totalClasses: number;
    totalBatches: number;
    todayAttendancePct: number;
    todayMarkedCount: number;
    pendingFees: number;
    feesCollected: number;
    upcomingTestsCount: number;
    pendingVideosCount: number;
    newEnquiriesCount: number;
  };
  charts: {
    classDistribution: ChartPoint[];
    monthlyFeeCollection: ChartPoint[];
    attendanceTrend: ChartPoint[];
    feeStatusBreakdown: { label: string; value: number; color: string }[];
  };
  recentAdmissions: { id: string; fullName: string; studentCode: string; admissionDate: string; status: string }[];
  recentNotices: { id: string; title: string; priority: string; category: string; publishAt: string }[];
  upcomingExams: { id: string; title: string; examDate: string; maxMarks: number }[];
  recentEnquiries: { id: string; studentName: string; interestedClass: string; phone: string; status: string }[];
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/overview");
      const d = await r.json();
      if (!r.ok || !d?.stats) {
        setError(d?.error || "Failed to load admin overview.");
        setData(null);
      } else {
        setData(d);
      }
    } catch {
      setError("Network error loading dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data?.stats) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-900">
        <p className="font-bold">Could not load dashboard metrics</p>
        <p className="mt-1 text-xs">{error || "Database connection unavailable."}</p>
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="mt-4 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-bold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const s = data.stats;

  const statCards = [
    {
      label: "Total Students",
      value: s.totalStudents,
      sub: `${s.activeStudents} active learners`,
      icon: GraduationCap,
      color: "bg-blue-50 text-[#1D4ED8]",
      href: "/admin/students",
    },
    {
      label: "Teachers & Faculty",
      value: s.totalTeachers,
      sub: `${s.totalBatches} active batches`,
      icon: UserCheck,
      color: "bg-indigo-50 text-indigo-700",
      href: "/admin/teachers",
    },
    {
      label: "Classes & Batches",
      value: `${s.totalClasses} / ${s.totalBatches}`,
      sub: "KG to 12th Standard",
      icon: BookOpen,
      color: "bg-amber-50 text-amber-700",
      href: "/admin/batches",
    },
    {
      label: "Today's Attendance",
      value: s.todayMarkedCount > 0 ? `${s.todayAttendancePct}%` : "Not marked",
      sub: `${s.todayMarkedCount} records today`,
      icon: CalendarCheck,
      color: "bg-emerald-50 text-emerald-700",
      href: "/admin/attendance",
    },
    {
      label: "Fees Collected",
      value: formatCurrency(s.feesCollected),
      sub: "Verified ledger receipts",
      icon: CreditCard,
      color: "bg-emerald-50 text-emerald-700",
      href: "/admin/fees",
    },
    {
      label: "Pending Fees",
      value: formatCurrency(s.pendingFees),
      sub: "Outstanding receivables",
      icon: CreditCard,
      color: "bg-red-50 text-red-700",
      href: "/admin/fees",
    },
    {
      label: "Upcoming Tests",
      value: s.upcomingTestsCount,
      sub: "Scheduled exams",
      icon: Calendar,
      color: "bg-purple-50 text-purple-700",
      href: "/admin/academics",
    },
    {
      label: "New Enquiries / Videos",
      value: `${s.newEnquiriesCount} / ${s.pendingVideosCount}`,
      sub: "New leads • Pending videos",
      icon: Megaphone,
      color: "bg-amber-50 text-amber-800",
      href: "/admin/enquiries",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0A1E46] to-[#1D4ED8] p-5 text-white shadow-md">
        <div>
          <h2 className="text-lg font-extrabold">Welcome back, Istekhar Ahmad Sir</h2>
          <p className="text-xs text-blue-100 mt-0.5">
            Excellence Academy Operations Hub • Academic Year 2026–27
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/students"
            className="rounded-xl bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#0A1E46] hover:bg-[#FACC15]"
          >
            + Add Student
          </Link>
          <Link
            href="/admin/attendance"
            className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
          >
            Mark Attendance
          </Link>
          <Link
            href="/admin/fees"
            className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
          >
            Record Payment
          </Link>
          <Link
            href="/admin/cms"
            className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
          >
            Edit Website CMS
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="group rounded-2xl border border-blue-100 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold text-slate-500">{card.label}</span>
              <span className={`rounded-xl p-2 ${card.color}`}>
                <card.icon className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">{card.value}</div>
            <div className="mt-1 text-xs text-slate-500">{card.sub}</div>
          </Link>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <BarChartCard
          title="Monthly Fee Collection (INR)"
          subtitle="Completed payments across recent months"
          data={data.charts.monthlyFeeCollection}
          valuePrefix="₹"
          barColor="#1D4ED8"
        />
        <BarChartCard
          title="Student Attendance Trends (%)"
          subtitle="Daily batch attendance percentage"
          data={data.charts.attendanceTrend}
          valueSuffix="%"
          barColor="#16A34A"
        />
        <BarChartCard
          title="Class-wise Student Distribution"
          subtitle="Active enrollments per standard"
          data={data.charts.classDistribution}
          barColor="#0A1E46"
        />
        <DonutBreakdownCard
          title="Fee Payment Status Breakdown"
          subtitle="Accounts by settlement state"
          segments={data.charts.feeStatusBreakdown}
        />
      </div>

      {/* Activity Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0A1E46] flex items-center gap-2">
              <Users className="h-4 w-4 text-[#1D4ED8]" /> Recent Admissions
            </h3>
            <Link href="/admin/students" className="text-xs font-bold text-[#1D4ED8]">
              View All →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {data.recentAdmissions.map((st) => (
              <div key={st.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold text-[#0A1E46]">{st.fullName}</p>
                  <p className="text-slate-500">
                    {st.studentCode} • Admitted {formatDate(st.admissionDate)}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                  {st.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0A1E46] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#F59E0B]" /> Recent Notifications &amp; Enquiries
            </h3>
            <Link href="/admin/enquiries" className="text-xs font-bold text-[#1D4ED8]">
              Manage Enquiries →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {data.recentEnquiries.map((enq) => (
              <div key={enq.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold text-[#0A1E46]">
                    {enq.studentName} ({enq.interestedClass})
                  </p>
                  <p className="text-slate-500">Phone: {enq.phone}</p>
                </div>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                  {enq.status.replace("_", " ")}
                </span>
              </div>
            ))}
            {data.recentNotices.slice(0, 2).map((n) => (
              <div key={n.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="truncate pr-3">
                  <p className="font-bold text-[#0A1E46] truncate">{n.title}</p>
                  <p className="text-slate-500">{formatDate(n.publishAt)}</p>
                </div>
                <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#1D4ED8]">
                  {n.priority}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {s.pendingVideosCount > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
          <div className="flex items-center gap-3">
            <Video className="h-5 w-5 text-amber-700" />
            <span className="font-bold text-amber-950">
              {s.pendingVideosCount} teacher-uploaded educational video(s) awaiting your approval.
            </span>
          </div>
          <Link
            href="/admin/videos"
            className="rounded-xl bg-[#0A1E46] px-3.5 py-2 font-bold text-white"
          >
            Review Videos
          </Link>
        </div>
      )}
    </div>
  );
}
