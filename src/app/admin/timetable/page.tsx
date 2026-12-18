"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface SlotRow {
  id: string;
  className: string;
  batchId: string;
  batchName: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  status: string;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function AdminTimetablePage() {
  const { toast } = useToast();
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string; classId: string }[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [batchFilter, setBatchFilter] = useState("");
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    batchId: "",
    subjectId: "",
    teacherId: "",
    dayOfWeek: "Monday",
    startTime: "16:00",
    endTime: "17:00",
    roomNumber: "Hall A",
  });

  const load = async () => {
    const [ttRes, bRes, cRes, tRes] = await Promise.all([
      fetch("/api/admin/timetable"),
      fetch("/api/admin/batches"),
      fetch("/api/admin/classes"),
      fetch("/api/admin/teachers"),
    ]);
    const [tt, b, c, t] = await Promise.all([ttRes.json(), bRes.json(), cRes.json(), tRes.json()]);
    setSlots(tt.timetable || []);
    setBatches(b.batches || []);
    setSubjects(c.subjects || []);
    setTeachers(t.teachers || []);
    if (b.batches?.[0] && !form.batchId) setForm((f) => ({ ...f, batchId: b.batches[0].id }));
    if (c.subjects?.[0] && !form.subjectId) setForm((f) => ({ ...f, subjectId: c.subjects[0].id }));
    if (t.teachers?.[0] && !form.teacherId) setForm((f) => ({ ...f, teacherId: t.teachers[0].id }));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const batch = batches.find((b) => b.id === form.batchId);
    const res = await fetch("/api/admin/timetable", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, classId: batch?.classId }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Schedule Conflict", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Schedule Added" });
    setOpen(false);
    load();
  };

  const toggleStatus = async (slot: SlotRow) => {
    await fetch(`/api/admin/timetable/${slot.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: slot.status === "cancelled" ? "scheduled" : "cancelled",
      }),
    });
    load();
  };

  const deleteSlot = async (id: string) => {
    await fetch(`/api/admin/timetable/${id}`, { method: "DELETE" });
    toast({ title: "Schedule Removed" });
    load();
  };

  const visibleSlots = batchFilter ? slots.filter((s) => s.batchId === batchFilter) : slots;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Timetable &amp; Scheduling</h2>
          <p className="text-xs text-slate-500">
            Weekly schedule grid with teacher &amp; room conflict checks.
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4 text-[#FACC15]" /> Add Schedule Slot
          </button>
        </div>
      </div>

      {/* Weekly View */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => {
          const daySlots = visibleSlots
            .filter((s) => s.dayOfWeek === day)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          return (
            <div key={day} className="rounded-2xl border border-blue-100 bg-white p-4 shadow-sm">
              <h3 className="text-sm font-extrabold text-[#0A1E46] border-b border-slate-100 pb-2 mb-3">
                {day}
              </h3>
              {daySlots.length === 0 ? (
                <p className="text-xs text-slate-400">No lectures scheduled.</p>
              ) : (
                <div className="space-y-2.5">
                  {daySlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-3 text-xs ${
                        slot.status === "cancelled"
                          ? "border-red-200 bg-red-50/50 opacity-70"
                          : "border-blue-100 bg-[#F8FBFF]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-extrabold text-[#1D4ED8]">
                            {slot.startTime} – {slot.endTime} • {slot.subjectName}
                          </div>
                          <div className="font-semibold text-[#0A1E46] mt-0.5">
                            {slot.batchName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {slot.teacherName} • {slot.roomNumber}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => toggleStatus(slot)}
                            className="rounded px-2 py-0.5 text-[10px] font-bold bg-white border border-slate-200"
                          >
                            {slot.status === "cancelled" ? "Restore" : "Cancel"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSlot(slot.id)}
                            className="rounded p-1 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Weekly Timetable Slot">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold block mb-1">Batch *</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Subject *</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Teacher *</label>
              <select
                value={form.teacherId}
                onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Day *</label>
              <select
                value={form.dayOfWeek}
                onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Start Time *</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">End Time *</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Room *</label>
            <input
              required
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Save Schedule Slot
          </button>
        </form>
      </Modal>
    </div>
  );
}
