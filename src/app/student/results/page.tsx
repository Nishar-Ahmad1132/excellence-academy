"use client";

import React, { useEffect, useState } from "react";
import { BarChartCard } from "@/components/ui/charts";
import { formatDate } from "@/lib/utils";

interface StudentResultsPayload {
  overallScorePct: number | null;
  examinations: { id: string; title: string; examDate: string; maxMarks: number; syllabus: string | null; status: string }[];
  results: {
    id: string;
    examTitle: string;
    examDate: string;
    subjectName: string;
    marksObtained: string;
    maxMarks: number;
    percentage: string;
    grade: string | null;
    remarks: string | null;
  }[];
}

export default function StudentResultsPage() {
  const [data, setData] = useState<StudentResultsPayload | null>(null);

  useEffect(() => {
    fetch("/api/student/portal")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  if (!data) return null;

  const chartData = data.results.map((r) => ({
    label: r.subjectName,
    value: Math.round(Number(r.percentage)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Examinations &amp; Performance</h2>
          <p className="text-xs text-slate-500">
            Test-wise marks, subject performance chart &amp; upcoming exam schedules.
          </p>
        </div>
        {data.overallScorePct !== null && (
          <div className="rounded-2xl bg-[#0A1E46] px-5 py-3 text-white">
            <div className="text-[10px] font-bold uppercase text-[#FACC15]">Overall Average</div>
            <div className="text-2xl font-extrabold">{data.overallScorePct}%</div>
          </div>
        )}
      </div>

      <BarChartCard
        title="Subject & Test Performance (%)"
        subtitle="Percentage scored across published assessments"
        data={chartData}
        valueSuffix="%"
        barColor="#1D4ED8"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] mb-3">Published Test Results</h3>
          <div className="space-y-3 text-xs">
            {data.results.map((r) => (
              <div key={r.id} className="rounded-xl border border-blue-100 bg-[#F8FBFF] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#0A1E46]">{r.examTitle}</span>
                  <span className="rounded-full bg-[#0A1E46] px-2.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                    Grade {r.grade}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-slate-600">
                  <span>{r.subjectName}</span>
                  <span className="font-bold text-[#1D4ED8]">
                    {r.marksObtained} / {r.maxMarks} ({r.percentage}%)
                  </span>
                </div>
                {r.remarks && <p className="mt-1 text-slate-500 italic">{r.remarks}</p>}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-extrabold text-[#0A1E46] mb-3">Examination Schedule</h3>
          <div className="space-y-3 text-xs">
            {data.examinations.map((ex) => (
              <div key={ex.id} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex justify-between">
                  <span className="font-bold text-[#0A1E46]">{ex.title}</span>
                  <span className="font-bold text-[#1D4ED8]">{formatDate(ex.examDate)}</span>
                </div>
                <p className="mt-1 text-slate-500">
                  Max Marks: {ex.maxMarks} • Status: {ex.status.replace("_", " ")}
                </p>
                {ex.syllabus && <p className="mt-1 text-slate-600">Syllabus: {ex.syllabus}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
