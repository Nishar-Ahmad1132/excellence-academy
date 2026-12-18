"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

interface ClassRow {
  id: string;
  name: string;
  level: string;
  displayOrder: number;
  capacity: number;
  enrolledCount: number;
  subjectsSummary: string | null;
  tuitionFeeMonthly: string;
  tuitionFeeAnnual: string;
  isActive: boolean;
}

export default function AdminClassesPage() {
  const { toast } = useToast();
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [subjects, setSubjects] = useState<{ id: string; name: string; code: string }[]>([]);
  const [years, setYears] = useState<{ id: string; name: string; status: string; isCurrent: boolean }[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    level: "secondary",
    capacity: 40,
    subjectsSummary: "All Subjects, English, Hindi, Maths, Science",
    tuitionFeeMonthly: 1800,
    tuitionFeeAnnual: 20000,
  });
  const [subForm, setSubForm] = useState({ name: "", code: "" });

  const load = async () => {
    const res = await fetch("/api/admin/classes");
    const data = await res.json();
    setClasses(data.classes || []);
    setSubjects(data.subjects || []);
    setYears(data.academicYears || []);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast({ title: "Class Created" });
      setAddOpen(false);
      load();
    } else {
      const d = await res.json();
      toast({ title: "Error", description: d.error, type: "error" });
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "subject", ...subForm }),
    });
    if (res.ok) {
      toast({ title: "Subject Added" });
      setSubOpen(false);
      setSubForm({ name: "", code: "" });
      load();
    }
  };

  const toggleActive = async (cls: ClassRow) => {
    await fetch(`/api/admin/classes/${cls.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !cls.isActive }),
    });
    toast({ title: `${cls.name} ${cls.isActive ? "deactivated" : "activated"}` });
    load();
  };

  const deleteClass = async (id: string) => {
    await fetch(`/api/admin/classes/${id}`, { method: "DELETE" });
    toast({ title: "Class Removed" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Classes, Subjects &amp; Academic Years</h2>
          <p className="text-xs text-slate-500">
            Configure KG to 12th Standard courses, capacities, fees &amp; public visibility.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubOpen(true)}
            className="rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#0A1E46]"
          >
            + Add Subject
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-4 w-4 text-[#FACC15]" /> Add Class
          </button>
        </div>
      </div>

      {/* Academic Years & Subjects Strip */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <h3 className="text-xs font-extrabold uppercase text-slate-400 mb-2">Academic Years</h3>
          <div className="flex flex-wrap gap-2">
            {years.map((y) => (
              <span
                key={y.id}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                  y.isCurrent ? "bg-[#0A1E46] text-[#FACC15]" : "bg-blue-50 text-[#1D4ED8]"
                }`}
              >
                {y.name} ({y.status})
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-blue-100 bg-white p-4">
          <h3 className="text-xs font-extrabold uppercase text-slate-400 mb-2">Active Subjects</h3>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <span key={s.id} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0A1E46]">
                {s.name} ({s.code})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Classes Table */}
      <div className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Class / Standard</th>
              <th className="px-4 py-3">Level</th>
              <th className="px-4 py-3">Enrolled / Capacity</th>
              <th className="px-4 py-3">Monthly / Annual Fee</th>
              <th className="px-4 py-3">Website Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {classes.map((c) => (
              <tr key={c.id} className="hover:bg-blue-50/40">
                <td className="px-4 py-3">
                  <div className="font-bold text-[#0A1E46]">{c.name}</div>
                  <div className="text-[11px] text-slate-500">{c.subjectsSummary}</div>
                </td>
                <td className="px-4 py-3 capitalize font-semibold">{c.level.replace("_", " ")}</td>
                <td className="px-4 py-3 font-bold">
                  {c.enrolledCount} / {c.capacity}
                </td>
                <td className="px-4 py-3">
                  <div>{formatCurrency(c.tuitionFeeMonthly)} / mo</div>
                  <div className="text-[11px] text-slate-500">{formatCurrency(c.tuitionFeeAnnual)} / yr</div>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      c.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Inactive"}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => deleteClass(c.id)}
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Class / Course">
        <form onSubmit={handleCreateClass} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold block mb-1">Class Name *</label>
              <input
                required
                placeholder="e.g. 6th Standard"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Level *</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="kg">KG</option>
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="higher_secondary">Higher Secondary</option>
              </select>
            </div>
            <div>
              <label className="font-bold block mb-1">Monthly Tuition (₹)</label>
              <input
                type="number"
                value={form.tuitionFeeMonthly}
                onChange={(e) => setForm({ ...form, tuitionFeeMonthly: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Annual Package (₹)</label>
              <input
                type="number"
                value={form.tuitionFeeAnnual}
                onChange={(e) => setForm({ ...form, tuitionFeeAnnual: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Subjects Summary</label>
            <input
              value={form.subjectsSummary}
              onChange={(e) => setForm({ ...form, subjectsSummary: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border px-4 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white">
              Save Class
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={subOpen} onClose={() => setSubOpen(false)} title="Add Subject">
        <form onSubmit={handleCreateSubject} className="space-y-3 text-xs">
          <div>
            <label className="font-bold block mb-1">Subject Name *</label>
            <input
              required
              placeholder="e.g. Marathi"
              value={subForm.name}
              onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Code *</label>
            <input
              required
              placeholder="e.g. MAR"
              value={subForm.code}
              onChange={(e) => setSubForm({ ...subForm, code: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <button type="submit" className="w-full rounded-xl bg-[#0A1E46] py-2.5 font-bold text-white">
            Create Subject
          </button>
        </form>
      </Modal>
    </div>
  );
}
