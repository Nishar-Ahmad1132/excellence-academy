"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { TableSkeleton } from "@/components/ui/skeletons";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";

interface StudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  address: string | null;
  classId: string | null;
  batchId: string | null;
  rollNumber: string | null;
  parentName: string;
  parentPhone: string;
  emergencyContact: string | null;
  admissionDate: string;
  status: string;
  className: string;
  batchName: string;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  feeStatus: string;
}

interface StudentDetail {
  student: StudentRow;
  attendanceHistory: { id: string; attendanceDate: string; status: string }[];
  feeAccount: {
    totalFee: string;
    discountAmount: string;
    netPayable: string;
    paidAmount: string;
    pendingAmount: string;
    status: string;
  } | null;
  payments: { id: string; amount: string; paymentDate: string; paymentMethod: string }[];
  results: { id: string; examTitle: string; marksObtained: string; maxMarks: number; percentage: string; grade: string }[];
}

export default function AdminStudentsPage() {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<{ id: string; name: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string; classId: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "code" | "pending">("code");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [deleting, setDeleting] = useState<StudentRow | null>(null);
  const [profileDetail, setProfileDetail] = useState<StudentDetail | null>(null);
  const [csvText, setCsvText] = useState(
    "fullName,email,parentName,parentPhone,className,gender\nRiya Patkar,riya.patkar@example.com,Sunil Patkar,9820011223,10th Standard (SSC),Female"
  );

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    gender: "Male",
    dateOfBirth: "",
    address: "Titwala East - 421102",
    classId: "",
    batchId: "",
    rollNumber: "",
    parentName: "",
    parentPhone: "",
    emergencyContact: "",
    totalFee: "",
    discountAmount: "0",
    status: "active",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, cRes, bRes] = await Promise.all([
        fetch("/api/admin/students"),
        fetch("/api/admin/classes"),
        fetch("/api/admin/batches"),
      ]);
      const [sData, cData, bData] = await Promise.all([sRes.json(), cRes.json(), bRes.json()]);
      setStudents(sData.students || []);
      setClasses(cData.classes || []);
      setBatches(bData.batches || []);
      if (cData.classes?.length && !form.classId) {
        setForm((f) => ({ ...f, classId: cData.classes[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, [form.classId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  const filtered = useMemo(() => {
    return students
      .filter((s) => {
        if (classFilter && s.classId !== classFilter) return false;
        if (statusFilter && s.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (
            !`${s.fullName} ${s.studentCode} ${s.email} ${s.parentName} ${s.parentPhone}`
              .toLowerCase()
              .includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.fullName.localeCompare(b.fullName);
        if (sortBy === "pending") return b.pendingAmount - a.pendingAmount;
        return b.studentCode.localeCompare(a.studentCode);
      });
  }, [students, search, classFilter, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        totalFee: form.totalFee ? Number(form.totalFee) : undefined,
        discountAmount: Number(form.discountAmount || 0),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Error", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Student Enrolled!", description: `${data.student.fullName} (${data.student.studentCode}) added.` });
    setAddOpen(false);
    setForm((f) => ({ ...f, fullName: "", email: "", phone: "", parentName: "", parentPhone: "", rollNumber: "" }));
    loadData();
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch(`/api/admin/students/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: editing.fullName,
        phone: editing.phone,
        classId: editing.classId,
        batchId: editing.batchId || "",
        rollNumber: editing.rollNumber,
        parentName: editing.parentName,
        parentPhone: editing.parentPhone,
        status: editing.status,
      }),
    });
    if (!res.ok) {
      const d = await res.json();
      toast({ title: "Update failed", description: d.error, type: "error" });
      return;
    }
    toast({ title: "Student Updated" });
    setEditing(null);
    loadData();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await fetch(`/api/admin/students/${deleting.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Student Removed" });
      setDeleting(null);
      loadData();
    }
  };

  const handleViewProfile = async (id: string) => {
    const res = await fetch(`/api/admin/students/${id}`);
    if (res.ok) {
      setProfileDetail(await res.json());
    }
  };

  const handleBulkImport = async () => {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) {
      toast({ title: "Invalid CSV", description: "Provide header row and at least 1 student row", type: "error" });
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const vals = line.split(",").map((v) => v.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = vals[i] || "";
      });
      return obj;
    });
    const res = await fetch("/api/admin/students/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Import failed", description: data.error, type: "error" });
      return;
    }
    toast({
      title: `Imported ${data.imported} student(s)`,
      description: data.errors?.length ? `${data.errors.length} skipped.` : undefined,
    });
    setImportOpen(false);
    loadData();
  };

  if (loading) return <TableSkeleton rows={6} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#0A1E46]">Student Directory</h2>
          <p className="text-xs text-slate-500">
            Manage admissions, batch transfers, promotions, fee summaries &amp; academic profiles.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-xs font-bold text-[#0A1E46] hover:bg-blue-50"
          >
            <Upload className="h-4 w-4 text-[#1D4ED8]" /> Bulk CSV Import
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A1E46] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#1D4ED8]"
          >
            <Plus className="h-4 w-4 text-[#FACC15]" /> Add New Student
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-blue-100 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, Student ID, email, or parent phone..."
            className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#1D4ED8]"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
        >
          <option value="">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="graduated">Graduated</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "name" | "code" | "pending")}
            className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
          >
            <option value="code">Sort: ID</option>
            <option value="name">Sort: Name</option>
            <option value="pending">Sort: Pending Fee</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FBFF] border-b border-blue-100 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Class &amp; Batch</th>
                <th className="px-4 py-3">Parent Contact</th>
                <th className="px-4 py-3">Fees (Paid / Pending)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.map((st) => (
                <tr key={st.id} className="hover:bg-blue-50/40">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#0A1E46]">{st.fullName}</div>
                    <div className="text-[11px] text-slate-500">
                      {st.studentCode} {st.rollNumber ? `• Roll ${st.rollNumber}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#0A1E46]">{st.className}</div>
                    <div className="text-[11px] text-slate-500">{st.batchName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{st.parentName}</div>
                    <div className="text-[11px] text-slate-500">{st.parentPhone}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-bold text-emerald-700">
                      Paid: {formatCurrency(st.paidAmount)}
                    </div>
                    <div className="text-[11px] font-semibold text-red-600">
                      Pending: {formatCurrency(st.pendingAmount)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        st.status === "active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {st.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleViewProfile(st.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-[#1D4ED8] hover:bg-blue-50"
                        title="View Complete Profile"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(st)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-100"
                        title="Edit / Transfer / Promote"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(st)}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                        title="Delete Student"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    No students match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>
            Showing {paginated.length} of {filtered.length} students
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-bold text-[#0A1E46]">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Student Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Enroll New Student"
        subtitle="Creates login account, parent profile, enrollment, and fee ledger"
        maxWidth="xl"
      >
        <form onSubmit={handleCreateStudent} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Email (Login ID) *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Class *</label>
              <select
                required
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
              <label className="font-bold text-[#0A1E46] block mb-1">Batch</label>
              <select
                value={form.batchId}
                onChange={(e) => setForm({ ...form, batchId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
              >
                <option value="">Assign later</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Parent / Guardian Name *</label>
              <input
                required
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Parent Phone *</label>
              <input
                required
                value={form.parentPhone}
                onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Roll Number</label>
              <input
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-[#0A1E46] block mb-1">Annual Fee Override (₹)</label>
              <input
                type="number"
                placeholder="Leave blank for class default"
                value={form.totalFee}
                onChange={(e) => setForm({ ...form, totalFee: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Default initial student password: <code className="font-bold">Student@123</code>
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white hover:bg-[#1D4ED8]"
            >
              Create Student
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit / Transfer / Promote Student Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit / Transfer / Promote Student"
      >
        {editing && (
          <form onSubmit={handleUpdateStudent} className="space-y-4 text-xs">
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
                <label className="font-bold block mb-1">Class (Promote / Change)</label>
                <select
                  value={editing.classId || ""}
                  onChange={(e) => setEditing({ ...editing, classId: e.target.value })}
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
                <label className="font-bold block mb-1">Batch (Transfer)</label>
                <select
                  value={editing.batchId || ""}
                  onChange={(e) => setEditing({ ...editing, batchId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="">Unassigned</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Roll Number</label>
                <input
                  value={editing.rollNumber || ""}
                  onChange={(e) => setEditing({ ...editing, rollNumber: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Parent Phone</label>
                <input
                  value={editing.parentPhone}
                  onChange={(e) => setEditing({ ...editing, parentPhone: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Account Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="graduated">Graduated</option>
                  <option value="transferred">Transferred</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white"
              >
                <ArrowUpRight className="h-3.5 w-3.5" /> Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* View Complete Profile Modal */}
      <Modal
        open={Boolean(profileDetail)}
        onClose={() => setProfileDetail(null)}
        title={profileDetail?.student.fullName || "Student Profile"}
        subtitle={`${profileDetail?.student.studentCode || ""} • ${profileDetail?.student.className || ""} (${profileDetail?.student.batchName || ""})`}
        maxWidth="2xl"
      >
        {profileDetail && (
          <div className="space-y-5 text-xs">
            <div className="grid gap-3 sm:grid-cols-3 rounded-xl bg-[#F8FBFF] p-4 border border-blue-100">
              <div>
                <span className="text-slate-400 font-bold uppercase">Parent / Guardian</span>
                <p className="font-bold text-[#0A1E46] mt-0.5">{profileDetail.student.parentName}</p>
                <p className="text-slate-500">{profileDetail.student.parentPhone}</p>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase">Fee Account</span>
                <p className="font-bold text-emerald-700 mt-0.5">
                  Paid: {formatCurrency(profileDetail.feeAccount?.paidAmount || 0)}
                </p>
                <p className="font-bold text-red-600">
                  Pending: {formatCurrency(profileDetail.feeAccount?.pendingAmount || 0)}
                </p>
              </div>
              <div>
                <span className="text-slate-400 font-bold uppercase">Attendance Summary</span>
                <p className="font-bold text-[#0A1E46] mt-0.5">
                  {profileDetail.attendanceHistory.filter((a) => a.status === "present" || a.status === "late").length} /{" "}
                  {profileDetail.attendanceHistory.length} sessions present
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-100 p-4">
                <h4 className="font-bold text-[#0A1E46] mb-2">Recent Exam Results</h4>
                {profileDetail.results.length === 0 ? (
                  <p className="text-slate-400">No exam results recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {profileDetail.results.map((r) => (
                      <div key={r.id} className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span>{r.examTitle}</span>
                        <span className="font-bold text-[#1D4ED8]">
                          {r.marksObtained}/{r.maxMarks} ({r.percentage}% • {r.grade})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="rounded-xl border border-slate-100 p-4">
                <h4 className="font-bold text-[#0A1E46] mb-2">Recent Fee Payments</h4>
                {profileDetail.payments.length === 0 ? (
                  <p className="text-slate-400">No payments recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {profileDetail.payments.map((p) => (
                      <div key={p.id} className="flex justify-between border-b border-slate-100 pb-1.5">
                        <span>
                          {formatDate(p.paymentDate)} ({p.paymentMethod.toUpperCase()})
                        </span>
                        <span className="font-bold text-emerald-700">{formatCurrency(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Student Import (CSV)"
        subtitle="Paste CSV rows with header: fullName,email,parentName,parentPhone,className,gender"
      >
        <div className="space-y-3 text-xs">
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 font-mono text-[11px]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleBulkImport}
              className="rounded-xl bg-[#0A1E46] px-5 py-2 font-bold text-white"
            >
              Import Students
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Student Account"
        message={`Permanently remove ${deleting?.fullName} (${deleting?.studentCode}) and all associated records?`}
        confirmLabel="Delete Student"
        destructive
      />
    </div>
  );
}
