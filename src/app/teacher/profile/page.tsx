"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export default function TeacherProfilePage() {
  const { toast } = useToast();
  const [teacher, setTeacher] = useState<{
    employeeCode: string;
    fullName: string;
    email: string;
    phone: string;
    designation: string;
    qualification: string;
    subjectsText: string;
    bio: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/teacher/portal")
      .then((r) => r.json())
      .then((d) => setTeacher(d.teacher));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;
    const res = await fetch("/api/teacher/portal", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: teacher.phone,
        qualification: teacher.qualification,
        bio: teacher.bio,
      }),
    });
    if (res.ok) {
      toast({ title: "Profile Updated" });
    }
  };

  if (!teacher) return null;

  return (
    <div className="max-w-2xl rounded-2xl border border-blue-100 bg-white p-6 shadow-sm space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">{teacher.fullName}</h2>
        <p className="text-xs font-semibold text-[#1D4ED8]">
          {teacher.employeeCode} • {teacher.designation}
        </p>
      </div>
      <form onSubmit={handleSave} className="space-y-4 text-xs">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="font-bold block mb-1">Email (Admin managed)</label>
            <input
              disabled
              value={teacher.email}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Subjects Assigned</label>
            <input
              disabled
              value={teacher.subjectsText}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Phone Number</label>
            <input
              value={teacher.phone}
              onChange={(e) => setTeacher({ ...teacher, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Qualification</label>
            <input
              value={teacher.qualification}
              onChange={(e) => setTeacher({ ...teacher, qualification: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
        </div>
        <div>
          <label className="font-bold block mb-1">Short Introduction / Bio</label>
          <textarea
            rows={3}
            value={teacher.bio || ""}
            onChange={(e) => setTeacher({ ...teacher, bio: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-5 py-2.5 font-bold text-white"
        >
          <Save className="h-4 w-4 text-[#FACC15]" /> Save Profile
        </button>
      </form>
    </div>
  );
}
