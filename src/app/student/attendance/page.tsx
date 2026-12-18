"use client";

import React, { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

interface AttData {
  attendance: {
    percentage: number;
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    history: { id: string; attendanceDate: string; status: string; remarks: string | null }[];
  };
}

export default function StudentAttendancePage() {
  const [data, setData] = useState<AttData | null>(null);

  useEffect(() => {
    fetch("/api/student/portal")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) return null;
  const a = data.attendance;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">My Attendance Record</h2>
        <p className="text-xs text-slate-500">
          Read-only verified attendance log marked by your faculty.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <div className="text-xs font-bold text-slate-500">Overall Percentage</div>
          <div className="mt-1 text-2xl font-extrabold text-[#1D4ED8]">{a.percentage}%</div>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="text-xs font-bold text-emerald-800">Present Days</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-950">{a.presentDays}</div>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="text-xs font-bold text-amber-900">Late Arrivals</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-950">{a.lateDays}</div>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4">
          <div className="text-xs font-bold text-red-800">Absent Days</div>
          <div className="mt-1 text-2xl font-extrabold text-red-950">{a.absentDays}</div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {a.history.map((h) => (
              <tr key={h.id}>
                <td className="px-4 py-3 font-semibold text-[#0A1E46]">
                  {formatDate(h.attendanceDate)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      h.status === "present"
                        ? "bg-emerald-100 text-emerald-800"
                        : h.status === "absent"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {h.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{h.remarks || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
