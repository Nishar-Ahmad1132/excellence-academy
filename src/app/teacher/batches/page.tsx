"use client";

import React, { useEffect, useState } from "react";

interface BatchItem {
  id: string;
  name: string;
  className: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  studentsCount: number;
}

interface StudentItem {
  id: string;
  studentCode: string;
  fullName: string;
  className: string;
  batchName: string;
  parentPhone: string;
  attendancePct: number;
  avgScorePct: number | null;
}

export default function TeacherBatchesPage() {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);

  useEffect(() => {
    fetch("/api/teacher/portal")
      .then((r) => r.json())
      .then((d) => {
        setBatches(d.batches || []);
        setStudents(d.students || []);
      });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">My Assigned Batches &amp; Students</h2>
        <p className="text-xs text-slate-500">
          View students enrolled in your batches along with attendance &amp; assessment performance.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {batches.map((b) => (
          <div key={b.id} className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#0A1E46]">{b.name}</h3>
            <p className="text-xs text-[#1D4ED8] font-semibold mt-0.5">{b.className}</p>
            <p className="text-xs text-slate-500 mt-2">
              {b.startTime} – {b.endTime} • {b.roomNumber}
            </p>
            <p className="mt-2 text-xs font-bold text-[#0A1E46]">{b.studentsCount} Students</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Batch</th>
              <th className="px-4 py-3">Parent Contact</th>
              <th className="px-4 py-3">Attendance %</th>
              <th className="px-4 py-3">Avg Exam Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3">
                  <div className="font-bold text-[#0A1E46]">{s.fullName}</div>
                  <div className="text-[11px] text-slate-400">{s.studentCode}</div>
                </td>
                <td className="px-4 py-3">{s.batchName}</td>
                <td className="px-4 py-3">{s.parentPhone}</td>
                <td className="px-4 py-3 font-bold text-emerald-700">{s.attendancePct}%</td>
                <td className="px-4 py-3 font-bold text-[#1D4ED8]">
                  {s.avgScorePct !== null ? `${s.avgScorePct}%` : "No tests yet"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
