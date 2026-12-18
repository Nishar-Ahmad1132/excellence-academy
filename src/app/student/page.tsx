"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, CalendarCheck, Clock, CreditCard, Play, Video } from "lucide-react";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentPortalPayload {
  student: {
    fullName: string;
    studentCode: string;
    className: string;
    batchName: string;
    rollNumber: string | null;
  };
  attendance: { percentage: number; presentDays: number; totalDays: number };
  fees: {
    account: { pendingAmount: string; status: string; paidAmount: string; netPayable: string } | null;
  };
  timetable: {
    todayName: string;
    todaySlots: { id: string; startTime: string; endTime: string; subjectName: string; teacherName: string; roomNumber: string }[];
  };
  examinations: { id: string; title: string; examDate: string; status: string }[];
  notices: { id: string; title: string; priority: string; publishAt: string }[];
  videos: { id: string; title: string; subjectName: string; teacherName: string; thumbnailUrl: string | null }[];
}

export default function StudentOverviewPage() {
  const [data, setData] = useState<StudentPortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/student/portal")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d?.student) {
          setError(d?.error || "No student profile available yet.");
        } else {
          setData(d);
        }
      })
      .catch(() => setError("Failed to load student portal."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <StatCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error || !data?.student) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950">
        <p className="font-bold">Student Portal Unavailable</p>
        <p className="mt-1">{error || "Enroll a student from Admin Dashboard first."}</p>
      </div>
    );
  }

  const upcomingTests = data.examinations.filter((e) => e.status === "scheduled");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#0A1E46] to-[#1D4ED8] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="rounded-full bg-[#FACC15] px-3 py-0.5 text-[10px] font-extrabold uppercase text-[#0A1E46]">
              {data.student.studentCode}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold">
              Welcome back, {data.student.fullName}!
            </h2>
            <p className="text-xs text-blue-100 mt-1">
              {data.student.className} • {data.student.batchName}{" "}
              {data.student.rollNumber ? `• Roll No: ${data.student.rollNumber}` : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/student/learning"
              className="rounded-xl bg-[#F59E0B] px-4 py-2 text-xs font-extrabold text-[#0A1E46]"
            >
              Watch Videos &amp; Homework
            </Link>
            <Link
              href="/student/fees"
              className="rounded-xl bg-white/15 px-4 py-2 text-xs font-bold text-white"
            >
              Fee Receipts
            </Link>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/student/attendance" className="rounded-2xl border border-blue-100 bg-white p-5 hover:shadow-md transition">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Attendance <CalendarCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700">
            {data.attendance.percentage}%
          </div>
          <div className="text-xs text-slate-500">
            {data.attendance.presentDays} / {data.attendance.totalDays} sessions present
          </div>
        </Link>

        <Link href="/student/fees" className="rounded-2xl border border-blue-100 bg-white p-5 hover:shadow-md transition">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Fee Status <CreditCard className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46] uppercase">
            {data.fees.account?.status || "Paid"}
          </div>
          <div className="text-xs text-slate-500">
            Pending: {formatCurrency(data.fees.account?.pendingAmount || 0)}
          </div>
        </Link>

        <Link href="/student/results" className="rounded-2xl border border-blue-100 bg-white p-5 hover:shadow-md transition">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Upcoming Tests <Calendar className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
            {upcomingTests.length}
          </div>
          <div className="text-xs text-slate-500">Scheduled assessments</div>
        </Link>

        <Link href="/student/learning" className="rounded-2xl border border-blue-100 bg-white p-5 hover:shadow-md transition">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Learning Videos <Video className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
            {data.videos.length}
          </div>
          <div className="text-xs text-slate-500">Available for your standard</div>
        </Link>
      </div>

      {/* Today's Timetable & Recent Notices */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-[#1D4ED8]" /> Today&apos;s Timetable ({data.timetable.todayName})
          </h3>
          {data.timetable.todaySlots.length === 0 ? (
            <p className="text-xs text-slate-400">No regular lectures scheduled for today.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {data.timetable.todaySlots.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between rounded-xl bg-[#F8FBFF] p-3 border border-blue-100">
                  <div>
                    <div className="font-bold text-[#0A1E46]">{slot.subjectName}</div>
                    <div className="text-slate-500">
                      {slot.teacherName} • {slot.roomNumber}
                    </div>
                  </div>
                  <span className="font-bold text-[#1D4ED8]">
                    {slot.startTime} – {slot.endTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] flex items-center gap-2 mb-3">
            <Bell className="h-4 w-4 text-[#F59E0B]" /> Recent Notices &amp; Circulars
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.notices.slice(0, 5).map((n) => (
              <div key={n.id} className="py-2.5 flex justify-between gap-2">
                <span className="font-semibold text-[#0A1E46]">{n.title}</span>
                <span className="text-slate-400 shrink-0">{formatDate(n.publishAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Latest Educational Videos */}
      <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-extrabold text-[#0A1E46]">Latest Study Videos</h3>
          <Link href="/student/learning" className="text-xs font-bold text-[#1D4ED8]">
            Open Learning Hub →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.videos.slice(0, 4).map((v) => (
            <Link
              key={v.id}
              href="/student/learning"
              className="group overflow-hidden rounded-xl border border-blue-100 bg-[#F8FBFF]"
            >
              <div className="relative aspect-video bg-[#0A1E46]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={v.thumbnailUrl || "/images/video-math.svg"}
                  alt={v.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <Play className="h-8 w-8 rounded-full bg-[#F59E0B] p-2 text-[#0A1E46] fill-current" />
                </span>
              </div>
              <div className="p-3 text-xs">
                <div className="font-bold text-[#0A1E46] line-clamp-1">{v.title}</div>
                <div className="text-slate-500 mt-0.5">{v.subjectName}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
