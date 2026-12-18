"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CalendarCheck, Clock, GraduationCap, Users, Video } from "lucide-react";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { formatDate } from "@/lib/utils";

interface TeacherPortalData {
  teacher: { fullName: string; designation: string; subjectsText: string };
  stats: {
    assignedBatchesCount: number;
    totalStudents: number;
    avgAttendancePct: number;
    upcomingClassesCount: number;
    uploadedVideosCount: number;
  };
  batches: { id: string; name: string; className: string; startTime: string; endTime: string; roomNumber: string; studentsCount: number }[];
  timetable: { id: string; dayOfWeek: string; startTime: string; endTime: string; subjectName: string; batchName: string; roomNumber: string }[];
  notices: { id: string; title: string; priority: string; publishAt: string }[];
}

export default function TeacherOverviewPage() {
  const [data, setData] = useState<TeacherPortalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/portal")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok || !d?.teacher) {
          setError(d?.error || "No teacher profile available yet.");
        } else {
          setData(d);
        }
      })
      .catch(() => setError("Failed to load teacher portal."))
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

  if (error || !data?.teacher) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950">
        <p className="font-bold">Teacher Portal Unavailable</p>
        <p className="mt-1">{error || "Add a teacher profile from Admin Dashboard first."}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#0A1E46] to-[#1D4ED8] p-5 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-extrabold">Welcome, {data.teacher.fullName}</h2>
          <p className="text-xs text-blue-100 mt-0.5">
            {data.teacher.designation} • {data.teacher.subjectsText}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/teacher/attendance"
            className="rounded-xl bg-[#F59E0B] px-3.5 py-2 text-xs font-extrabold text-[#0A1E46]"
          >
            Mark Attendance
          </Link>
          <Link
            href="/teacher/videos"
            className="rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white"
          >
            Upload Video
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-5">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Assigned Batches <Users className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
            {data.stats.assignedBatchesCount}
          </div>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-5">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            My Students <GraduationCap className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
            {data.stats.totalStudents}
          </div>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-5">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Batch Attendance Avg <CalendarCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700">
            {data.stats.avgAttendancePct}%
          </div>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-5">
          <div className="flex justify-between text-xs font-bold text-slate-500">
            Uploaded Videos <Video className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0A1E46]">
            {data.stats.uploadedVideosCount}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-[#1D4ED8]" /> Upcoming Classes
          </h3>
          <div className="space-y-2.5 text-xs">
            {data.timetable.slice(0, 6).map((slot) => (
              <div key={slot.id} className="flex items-center justify-between rounded-xl bg-[#F8FBFF] p-3 border border-blue-100">
                <div>
                  <div className="font-bold text-[#0A1E46]">
                    {slot.dayOfWeek} • {slot.subjectName}
                  </div>
                  <div className="text-slate-500">
                    {slot.batchName} ({slot.roomNumber})
                  </div>
                </div>
                <span className="font-bold text-[#1D4ED8]">
                  {slot.startTime} – {slot.endTime}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] flex items-center gap-2 mb-3">
            <Bell className="h-4 w-4 text-[#F59E0B]" /> Academy Notices
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {data.notices.map((n) => (
              <div key={n.id} className="py-2.5 flex justify-between gap-2">
                <span className="font-semibold text-[#0A1E46]">{n.title}</span>
                <span className="text-slate-400 shrink-0">{formatDate(n.publishAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
