"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { downloadTableReportPdf } from "@/lib/pdf";

const REPORT_TYPES = [
  { id: "students", label: "Student List" },
  { id: "class_students", label: "Class-wise Students" },
  { id: "batch_students", label: "Batch-wise Students" },
  { id: "attendance", label: "Attendance Report" },
  { id: "fee_collection", label: "Fee Collection Report" },
  { id: "pending_fees", label: "Pending Fees Report" },
  { id: "timetable", label: "Teacher-wise Timetable" },
  { id: "exam_results", label: "Examination Results" },
  { id: "enquiries", label: "Admission Enquiry Report" },
];

export default function AdminReportsPage() {
  const [type, setType] = useState("students");
  const [classId, setClassId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [preview, setPreview] = useState<{
    title: string;
    headers: string[];
    rows: (string | number)[][];
  }>({ title: "Report", headers: [], rows: [] });

  useEffect(() => {
    Promise.all([fetch("/api/admin/classes"), fetch("/api/admin/batches")])
      .then(([c, b]) => Promise.all([c.json(), b.json()]))
      .then(([cData, bData]) => {
        setClasses(cData.classes || []);
        setBatches(bData.batches || []);
      });
  }, []);

  const buildQuery = useCallback(
    (format: string) => {
      const p = new URLSearchParams({ type, format });
      if (classId) p.set("classId", classId);
      if (batchId) p.set("batchId", batchId);
      if (from) p.set("from", from);
      if (to) p.set("to", to);
      return p.toString();
    },
    [type, classId, batchId, from, to]
  );

  useEffect(() => {
    fetch(`/api/admin/reports?${buildQuery("json")}`)
      .then((r) => r.json())
      .then((d) => setPreview(d));
  }, [buildQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Reports &amp; Exports</h2>
          <p className="text-xs text-slate-500">
            Generate filtered institute reports in PDF, Excel (.xlsx), and CSV formats.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadTableReportPdf(preview.title, preview.headers, preview.rows)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-[#FACC15]"
          >
            <FileText className="h-4 w-4" /> Export PDF
          </button>
          <a
            href={`/api/admin/reports?${buildQuery("xlsx")}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
          >
            <FileSpreadsheet className="h-4 w-4" /> Export Excel
          </a>
          <a
            href={`/api/admin/reports?${buildQuery("csv")}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#0A1E46]"
          >
            <Download className="h-4 w-4 text-[#1D4ED8]" /> Export CSV
          </a>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 sm:grid-cols-5 text-xs">
        <div className="sm:col-span-2">
          <label className="font-bold text-slate-500 block mb-1">Report Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold"
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">Class</label>
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">Batch</label>
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="font-bold text-slate-500 block mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-2 py-2"
            />
          </div>
          <div>
            <label className="font-bold text-slate-500 block mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-2 py-2"
            />
          </div>
        </div>
      </div>

      {/* Preview Table */}
      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3 text-xs font-bold text-[#0A1E46]">
          {preview.title} ({preview.rows.length} record(s))
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              {preview.headers.map((h) => (
                <th key={h} className="px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {preview.rows.slice(0, 50).map((row, idx) => (
              <tr key={idx} className="hover:bg-blue-50/30">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-2.5 text-slate-700">
                    {String(cell ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
