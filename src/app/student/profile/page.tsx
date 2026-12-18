"use client";

import React, { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

interface ProfilePayload {
  student: {
    studentCode: string;
    fullName: string;
    email: string;
    phone: string | null;
    gender: string | null;
    dateOfBirth: string | null;
    address: string | null;
    className: string;
    batchName: string;
    batchTiming: string;
    rollNumber: string | null;
    parentName: string;
    parentPhone: string;
    emergencyContact: string | null;
    admissionDate: string;
    status: string;
  };
}

export default function StudentProfilePage() {
  const [data, setData] = useState<ProfilePayload | null>(null);

  useEffect(() => {
    fetch("/api/student/portal")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) return null;
  const s = data.student;

  const rows = [
    ["Student ID", s.studentCode],
    ["Full Name", s.fullName],
    ["Class / Standard", s.className],
    ["Assigned Batch", `${s.batchName} ${s.batchTiming ? `(${s.batchTiming})` : ""}`],
    ["Roll Number", s.rollNumber || "—"],
    ["Email Address", s.email],
    ["Phone", s.phone || "—"],
    ["Date of Birth", formatDate(s.dateOfBirth)],
    ["Gender", s.gender || "—"],
    ["Admission Date", formatDate(s.admissionDate)],
    ["Parent / Guardian", s.parentName],
    ["Parent Phone", s.parentPhone],
    ["Emergency Contact", s.emergencyContact || s.parentPhone],
    ["Residential Address", s.address || "—"],
  ];

  return (
    <div className="max-w-3xl rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">{s.fullName}</h2>
          <p className="text-xs font-semibold text-[#1D4ED8]">
            {s.studentCode} • {s.className}
          </p>
        </div>
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase text-emerald-800">
          {s.status}
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 text-xs">
        {rows.map(([label, val]) => (
          <div key={label} className="rounded-xl bg-[#F8FBFF] p-3.5 border border-blue-100">
            <div className="text-[10px] font-bold uppercase text-slate-400">{label}</div>
            <div className="mt-1 font-bold text-[#0A1E46]">{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
