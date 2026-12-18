"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Save } from "lucide-react";
import { useToast } from "@/components/ui/toast";

interface AttendanceStudent {
  studentId: string;
  studentCode: string;
  fullName: string;
  rollNumber: string | null;
  todayStatus: "present" | "absent" | "late" | "excused";
  todayRemarks: string;
  alreadyMarked: boolean;
  totalSessions: number;
  presentSessions: number;
  attendancePercentage: number;
}

export default function AdminAttendancePage() {
  const { toast } = useToast();
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [batchId, setBatchId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [topic, setTopic] = useState("");
  const [rows, setRows] = useState<AttendanceStudent[]>([]);
  const [lowAlerts, setLowAlerts] = useState<AttendanceStudent[]>([]);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (selectedBatch?: string, selectedDate?: string) => {
    const params = new URLSearchParams();
    if (selectedBatch) params.set("batchId", selectedBatch);
    if (selectedDate) params.set("date", selectedDate);
    const res = await fetch(`/api/admin/attendance?${params.toString()}`);
    const data = await res.json();
    if (res.ok) {
      setBatches(data.batches || []);
      if (!selectedBatch && data.activeBatchId) setBatchId(data.activeBatchId);
      setRows(data.students || []);
      setLowAlerts(data.lowAttendance || []);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, [load]);

  const setStatus = (studentId: string, status: AttendanceStudent["todayStatus"]) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, todayStatus: status } : r))
    );
  };

  const markAll = (status: AttendanceStudent["todayStatus"]) => {
    setRows((prev) => prev.map((r) => ({ ...r, todayStatus: status })));
  };

  const handleSave = async () => {
    if (!batchId || rows.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          attendanceDate: date,
          topic,
          records: rows.map((r) => ({
            studentId: r.studentId,
            status: r.todayStatus,
            remarks: r.todayRemarks,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Save failed", description: data.error, type: "error" });
        return;
      }
      toast({ title: "Attendance Saved", description: `Marked ${data.count} student(s) for ${date}.` });
      load(batchId, date);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Attendance Management</h2>
          <p className="text-xs text-slate-500">
            Mark individual or bulk batch attendance with duplicate prevention &amp; low-attendance tracking.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => markAll("present")}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
          >
            Mark All Present
          </button>
          <button
            type="button"
            disabled={saving || rows.length === 0}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white disabled:opacity-50"
          >
            <Save className="h-4 w-4 text-[#FACC15]" />
            {saving ? "Saving..." : "Save Attendance"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 sm:grid-cols-3 text-xs">
        <div>
          <label className="font-bold text-slate-500 block mb-1">Select Batch</label>
          <select
            value={batchId}
            onChange={(e) => {
              setBatchId(e.target.value);
              load(e.target.value, date);
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">Session Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              load(batchId, e.target.value);
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
          />
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">Lesson / Topic Covered</label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Algebra Practice Set 2.2"
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </div>
      </div>

      {lowAlerts.length > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs">
          <div className="flex items-center gap-2 font-bold text-red-900 mb-1">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            Low Attendance Alert (&lt; 75%)
          </div>
          <div className="flex flex-wrap gap-2">
            {lowAlerts.map((a) => (
              <span key={a.studentId} className="rounded-lg bg-white px-2.5 py-1 font-semibold text-red-800 border border-red-200">
                {a.fullName} ({a.attendancePercentage}%)
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Attendance Table */}
      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Overall Attendance</th>
              <th className="px-4 py-3">Mark Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((st) => (
              <tr key={st.studentId}>
                <td className="px-4 py-3">
                  <div className="font-bold text-[#0A1E46] flex items-center gap-1.5">
                    {st.fullName}
                    {st.alreadyMarked && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {st.studentCode} {st.rollNumber ? `• Roll ${st.rollNumber}` : ""}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`font-bold ${
                      st.attendancePercentage < 75 ? "text-red-600" : "text-emerald-700"
                    }`}
                  >
                    {st.attendancePercentage}%
                  </span>{" "}
                  <span className="text-slate-400">
                    ({st.presentSessions}/{st.totalSessions} sessions)
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(["present", "absent", "late", "excused"] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setStatus(st.studentId, status)}
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-bold capitalize transition ${
                          st.todayStatus === status
                            ? status === "present"
                              ? "bg-emerald-600 text-white"
                              : status === "absent"
                              ? "bg-red-600 text-white"
                              : status === "late"
                              ? "bg-amber-500 text-[#0A1E46]"
                              : "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-slate-400">
                  No students enrolled in this batch yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
