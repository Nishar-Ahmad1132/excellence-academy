"use client";

import React, { useEffect, useState } from "react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

interface SlotItem {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  batchName: string;
  roomNumber: string;
  status: string;
}

export default function TeacherTimetablePage() {
  const [slots, setSlots] = useState<SlotItem[]>([]);

  useEffect(() => {
    fetch("/api/teacher/portal")
      .then((r) => r.json())
      .then((d) => setSlots(d.timetable || []));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#0A1E46]">My Weekly Timetable</h2>
        <p className="text-xs text-slate-500">Assigned lectures and test sessions across batches.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => {
          const daySlots = slots.filter((s) => s.dayOfWeek === day);
          return (
            <div key={day} className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#0A1E46] border-b border-slate-100 pb-2 mb-3">
                {day}
              </h3>
              {daySlots.length === 0 ? (
                <p className="text-xs text-slate-400">No lectures scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {daySlots.map((s) => (
                    <div key={s.id} className="rounded-xl bg-[#F8FBFF] border border-blue-100 p-3 text-xs">
                      <div className="font-extrabold text-[#1D4ED8]">
                        {s.startTime} – {s.endTime} • {s.subjectName}
                      </div>
                      <div className="font-semibold text-[#0A1E46]">{s.batchName}</div>
                      <div className="text-[11px] text-slate-500">{s.roomNumber}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
