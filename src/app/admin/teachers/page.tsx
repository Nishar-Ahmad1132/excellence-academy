"use client";

import React, { useEffect, useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { TableSkeleton } from "@/components/ui/skeletons";
import { useToast } from "@/components/ui/toast";

interface TeacherRow {
  id: string;
  employeeCode: string;
  fullName: string;
  phone: string;
  email: string;
  designation: string;
  qualification: string;
  experienceYears: number;
  subjectsText: string;
  bio: string | null;
  isPublic: boolean;
  status: string;
  assignedBatches: { id: string; name: string; roomNumber: string }[];
}

export default function AdminTeachersPage() {
  const { toast } = useToast();
  const [teachers, setTeachers] = useState<TeacherRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [deleting, setDeleting] = useState<TeacherRow | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    designation: "Subject Teacher",
    qualification: "M.Sc., B.Ed.",
    experienceYears: 3,
    subjectsText: "Mathematics, Science",
    bio: "",
    isPublic: true,
  });

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/teachers");
    const data = await res.json();
    setTeachers(data.teachers || []);
    setLoading(false);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/teachers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Teacher Added", description: `${data.teacher.fullName} created.` });
    setAddOpen(false);
    load();
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch(`/api/admin/teachers/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    if (res.ok) {
      toast({ title: "Teacher Profile Updated" });
      setEditing(null);
      load();
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await fetch(`/api/admin/teachers/${deleting.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Teacher Removed" });
      setDeleting(null);
      load();
    }
  };

  if (loading) return <TableSkeleton rows={5} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Teacher Management</h2>
          <p className="text-xs text-slate-500">
            Manage faculty profiles, qualifications, assigned batches &amp; website visibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4 text-[#FACC15]" /> Add Teacher
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {teachers.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold text-[#1D4ED8]">{t.employeeCode}</span>
                  <h3 className="text-base font-extrabold text-[#0A1E46]">{t.fullName}</h3>
                  <p className="text-xs font-semibold text-slate-600">
                    {t.designation} • {t.qualification} ({t.experienceYears} yrs)
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditing(t)}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(t)}
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-3 text-xs text-slate-600">
                <p>
                  <span className="font-bold">Subjects:</span> {t.subjectsText}
                </p>
                <p className="mt-1">
                  <span className="font-bold">Contact:</span> {t.phone} • {t.email}
                </p>
              </div>
              {t.assignedBatches?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {t.assignedBatches.map((b) => (
                    <span
                      key={b.id}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-[#1D4ED8]"
                    >
                      {b.name} ({b.roomNumber})
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className={t.isPublic ? "text-emerald-700 font-bold" : "text-slate-400"}>
                {t.isPublic ? "Visible on Public Website" : "Hidden from Website"}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold uppercase text-emerald-800">
                {t.status}
              </span>
            </div>
          </div>
        ))}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Teacher Account">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold block mb-1">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Email *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Phone *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Designation *</label>
              <input
                required
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Qualification *</label>
              <input
                required
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">Experience (Years)</label>
              <input
                type="number"
                value={form.experienceYears}
                onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold block mb-1">Subjects Taught *</label>
            <input
              required
              value={form.subjectsText}
              onChange={(e) => setForm({ ...form, subjectsText: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold block mb-1">Short Bio</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
          </div>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
            />
            Display on Public Website &ldquo;Our Teachers&rdquo; section
          </label>
          <p className="text-[11px] text-slate-500">Default password: <code>Teacher@123</code></p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border px-4 py-2">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white">
              Add Teacher
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit Teacher Profile">
        {editing && (
          <form onSubmit={handleUpdate} className="space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="font-bold block mb-1">Full Name</label>
                <input
                  value={editing.fullName}
                  onChange={(e) => setEditing({ ...editing, fullName: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Designation</label>
                <input
                  value={editing.designation}
                  onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Subjects</label>
                <input
                  value={editing.subjectsText}
                  onChange={(e) => setEditing({ ...editing, subjectsText: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={editing.isPublic}
                onChange={(e) => setEditing({ ...editing, isPublic: e.target.checked })}
              />
              Show on Public Website
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-xl border px-4 py-2">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Remove Teacher"
        message={`Remove ${deleting?.fullName} from Excellence Academy?`}
        confirmLabel="Remove"
        destructive
      />
    </div>
  );
}
