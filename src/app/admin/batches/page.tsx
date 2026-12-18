"use client";

import React, { useEffect, useState } from "react";
import { Clock, MapPin, Plus, Trash2, Users } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";

interface BatchRow {
  id: string;
  batchCode: string;
  name: string;
  classId: string;
  className: string;
  teacherName: string;
  subjectsText: string | null;
  startTime: string;
  endTime: string;
  daysOfWeek: string[];
  maxCapacity: number;
  enrolledCount: number;
  roomNumber: string;
  status: string;
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function AdminBatchesPage() {
  const { toast } = useToast();
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [teachers, setTeachers] = useState<{ id: string; fullName: string }[]>([]);
  const [open, setOpen] = useState(false);

  const [form, setForm] = useState({
    batchCode: "EA-NEW-01",
    name: "",
    classId: "",
    primaryTeacherId: "",
    subjectsText: "Mathematics, Science, English",
    startDate: new Date().toISOString().slice(0, 10),
    startTime: "16:00",
    endTime: "17:30",
    daysOfWeek: ["Monday", "Wednesday", "Friday"],
    maxCapacity: 30,
    roomNumber: "Room 202",
    status: "active",
  });

  const load = async () => {
    const [bRes, cRes, tRes] = await Promise.all([
      fetch("/api/admin/batches"),
      fetch("/api/admin/classes"),
      fetch("/api/admin/teachers"),
    ]);
    const [bData, cData, tData] = await Promise.all([bRes.json(), cRes.json(), tRes.json()]);
    setBatches(bData.batches || []);
    setClasses(cData.classes || []);
    setTeachers(tData.teachers || []);
    if (cData.classes?.[0] && !form.classId) {
      setForm((f) => ({ ...f, classId: cData.classes[0].id }));
    }
    if (tData.teachers?.[0] && !form.primaryTeacherId) {
      setForm((f) => ({ ...f, primaryTeacherId: tData.teachers[0].id }));
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleDay = (day: string) => {
    setForm((f) => ({
      ...f,
      daysOfWeek: f.daysOfWeek.includes(day)
        ? f.daysOfWeek.filter((d) => d !== day)
        : [...f.daysOfWeek, day],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Schedule Conflict / Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Batch Created", description: `${data.batch.name} is now active.` });
    setOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/batches/${id}`, { method: "DELETE" });
    toast({ title: "Batch Deleted" });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Batch Management</h2>
          <p className="text-xs text-slate-500">
            Monitor batch capacities, room allocations &amp; automatic teacher/room conflict checks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Create Batch
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {batches.map((b) => {
          const capPct = Math.min(100, Math.round((b.enrolledCount / Math.max(1, b.maxCapacity)) * 100));
          return (
            <div key={b.id} className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold text-[#1D4ED8]">{b.batchCode}</span>
                  <h3 className="text-base font-extrabold text-[#0A1E46]">{b.name}</h3>
                  <p className="text-xs text-slate-500">
                    {b.className} • {b.teacherName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(b.id)}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>
                    {b.startTime} – {b.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-red-500" />
                  <span>{b.roomNumber}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {(b.daysOfWeek || []).map((d) => (
                    <span key={d} className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0A1E46]">
                      {d.slice(0, 3)}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                  <span className="flex items-center gap-1 text-slate-500">
                    <Users className="h-3.5 w-3.5" /> Capacity
                  </span>
                  <span className="text-[#0A1E46]">
                    {b.enrolledCount} / {b.maxCapacity} seats ({capPct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1D4ED8]"
                    style={{ width: `${capPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create New Batch"
        subtitle="Automatically prevents conflicting teacher schedules and room bookings"
      >
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold block mb-1">Batch Code *</label>
              <input
                required
                value={form.batchCode}
                onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Batch Name *</label>
              <input
                required
                placeholder="e.g. 10th SSC Evening Batch B"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Class *</label>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Primary Teacher</label>
              <select
                value={form.primaryTeacherId}
                onChange={(e) => setForm({ ...form, primaryTeacherId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">Unassigned</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Start Time *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">End Time *</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Room Number *</label>
              <input
                required
                value={form.roomNumber}
                onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Max Capacity</label>
              <input
                type="number"
                value={form.maxCapacity}
                onChange={(e) => setForm({ ...form, maxCapacity: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Days of Week *</label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`rounded-lg px-3 py-1.5 font-bold ${
                    form.daysOfWeek.includes(day)
                      ? "bg-[#1D4ED8] text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Create Batch
          </button>
        </form>
      </Modal>
    </div>
  );
}
